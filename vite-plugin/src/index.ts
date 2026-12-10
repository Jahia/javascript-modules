import { clientLibs, serverLibs } from "javascript-modules-engine/shared-libs.mjs";
import path from "node:path";
import { styleText } from "node:util";
import { globSync } from "tinyglobby";
import {
  normalizePath,
  type Manifest,
  type Plugin,
  type PluginOption,
  type ViteBuilder,
} from "vite";
import { buildSuccessful } from "./build-successful.js";
import { insertFilename } from "./insert-filename.js";
import { multiEntry } from "./multi-entry.js";

/** Location of the manifest in the client bundle, it never reaches the disk. */
const manifestFileName = ".vite/manifest.json";

export default function jahia(
  options: {
    /**
     * Source directory where to find all source files.
     *
     * @default "src"
     */
    inputDir?: string;

    /**
     * Directory where to put all built files.
     *
     * @default "dist"
     */
    outputDir?: string;

    /**
     * Directory where to put all built assets (e.g. images, fonts, etc.).
     *
     * This directory will be nested in the `outputDir` directory.
     *
     * @default "assets"
     */
    assetsDir?: string;

    /** Options for the client-side loader. */
    client?: {
      /**
       * Glob pattern(s) used to find all client-side code in `inputDir`.
       *
       * See [tinyglobby](https://www.npmjs.com/package/tinyglobby) for supported patterns.
       *
       * @default "**‍/*.client.{jsx,tsx}"
       */
      inputGlob?: string | string[];
      /**
       * Where to put the client-side bundle, nested in the `outputDir` directory. In production,
       * all entries are in this directory with a content hash (e.g. `Foo.client-[hash].js`). In
       * watch mode, it has the same structure as the source directory.
       *
       * @default "client"
       */
      outputDir?: string;
      /**
       * Enable source maps for client-side files.
       *
       * @default `true` in dev mode, `false` otherwise
       * @see https://vite.dev/config/build-options.html#build-sourcemap
       */
      sourcemap?: boolean | "hidden" | "inline" | undefined;
      /**
       * Enable hashing for client-side entry files.
       *
       * @default `false` in dev mode, `true` otherwise
       */
      hashEntries?: boolean;
    };

    /** Options for the server-side bundle. */
    server?: {
      /**
       * Entrypoint for the server-side bundle.
       *
       * [Glob patterns are
       * supported.](https://www.npmjs.com/package/@rollup/plugin-multi-entry#supported-input-types)
       *
       * @default "**‍/*.server.{jsx.tsx}"
       */
      inputGlob?: string;
      /**
       * Where to put the server-side bundle. As the bundle is a single file, this is the path to
       * the output file, relative to the `outputDir` directory, without the extension.
       *
       * @default "server/index.js"
       */
      outputFile?: string;
      /**
       * Enable source maps for the server-side bundle.
       *
       * @default `true`
       * @see https://vite.dev/config/build-options.html#build-sourcemap
       */
      sourcemap?: boolean | "hidden" | "inline" | undefined;
    };

    /**
     * Function to execute when the build is complete in watch mode. Can be used to automatically
     * deploy your module to a local Jahia instance.
     *
     * @default undefined
     */
    watchCallback?: () => void | Promise<void>;
  } = {},
): PluginOption {
  const assetsDir = options.assetsDir ?? "assets";
  const clientBaseDir = options.inputDir ?? "src";
  const outputDir = options.outputDir ?? "dist";
  const clientOutputDir = options.client?.outputDir ?? "client";
  const clientInputGlob = options.client?.inputGlob ?? "**/*.client.{jsx,tsx}";

  const clientEntries = globSync(clientInputGlob, {
    cwd: clientBaseDir,
  });

  if (clientEntries.length === 0) {
    console.warn(
      `${styleText("yellowBright", "[@jahia/vite-plugin] Skipping client build because there are no entry files...")}
 • If this is the intended behavior, you can safely ignore this message
 • Otherwise, ensure that your client files are properly configured in the plugin options
   Client base directory: ${styleText("cyanBright", options.inputDir ?? "src (default value)")}
   Client glob pattern:   ${styleText("cyanBright", String(options.client?.inputGlob ?? "**/*.client.{jsx,tsx} (default value)"))}`,
    );
  }

  // In production, add a hash to client files to allow caching them forever.
  // In watch mode, keep stable names: the SSR build does not run again when only a
  // client file changes. Set by the `config` hook.
  let hashClientEntries = false;

  const main: Plugin = {
    name: "@jahia/vite-plugin",

    /**
     * Configuration hook.
     *
     * Updating the configuration can be done both by mutation or by merging. We use both methods to
     * offer the best experience for the user.
     *
     * @see https://vite.dev/guide/api-plugin.html#config
     */
    config(config) {
      // Mutate the configuration to set base settings if they are not already set
      // Enable the modern JSX runtime
      config.esbuild ??= { jsx: "automatic" };

      hashClientEntries = options.client?.hashEntries ?? !config.build?.watch;

      return {
        // Build all environments https://vite.dev/guide/api-environment-frameworks.html#environments-during-build
        builder: config.builder?.buildApp
          ? {}
          : {
              // Custom hook to make sure the client build runs before the SSR build
              async buildApp(builder: ViteBuilder) {
                const { client, ...environments } = builder.environments;

                // Skip the client build if there are no islands
                if (clientEntries.length > 0 && client && !client.isBuilt)
                  await builder.build(client);

                for (const environment of Object.values(environments))
                  if (!environment.isBuilt) await builder.build(environment);
              },
            },

        // Enforce bundling of all dependencies
        ssr: { noExternal: true },
        // Replace process.env.NODE_ENV with the actual value
        define: {
          "process.env.NODE_ENV": JSON.stringify(
            config.build?.watch ? "development" : "production",
          ),
        },
        // Define the environments (client and ssr)
        environments: {
          client: {
            build: {
              sourcemap: options.client?.sourcemap ?? Boolean(config.build?.watch),
              // Assets will be emitted in the SSR build
              emitAssets: false,
              assetsDir,
              // Emit a manifest if we want file hashes
              manifest: hashClientEntries && manifestFileName,
              rollupOptions: {
                input: Object.fromEntries(
                  clientEntries.map((file) => [file, path.posix.join(clientBaseDir, file)]),
                ),
                output: {
                  dir: outputDir,
                  entryFileNames: hashClientEntries
                    ? // Flatten the structure, insert a hash in the filename
                      ({ name }) =>
                        path.posix.join(
                          clientOutputDir,
                          `${path.posix.basename(name, path.posix.extname(name))}-[hash].js`,
                        )
                    : // In watch mode, keep the source structure
                      path.posix.join(clientOutputDir, "[name].js"),
                },
                // By default, Vite only keep side effects, but entry points work by exporting a
                // default function component. Ensure entry points keep their "signature" (i.e.
                // their exports).
                preserveEntrySignatures: "allow-extension",
                external: Object.keys(clientLibs),
                plugins: [
                  {
                    name: "forbid-library",
                    resolveId(id) {
                      if (id === "@jahia/javascript-modules-library") {
                        throw new Error(
                          `You cannot import '@jahia/javascript-modules-library' in the client bundle`,
                        );
                      }
                    },
                  },
                  // Only add the callback plugin in watch mode
                  config.build?.watch &&
                    options.watchCallback &&
                    buildSuccessful(options.watchCallback),
                ],
              },
            },
          },
          ssr: {
            build: {
              sourcemap: options.server?.sourcemap ?? true,
              // Emit assets, produce a single CSS file
              emitAssets: true,
              assetsDir,
              cssCodeSplit: false,
              emptyOutDir: false,
              rollupOptions: {
                input: path.posix.join(
                  options.inputDir ?? "src",
                  options.server?.inputGlob ?? "**/*.server.{jsx,tsx}",
                ),
                output: {
                  dir: outputDir,
                  chunkFileNames: "server/[name]-[hash].js",
                  // Produce a consistent name for the style file, hash other assets
                  assetFileNames: ({ originalFileNames }) =>
                    path.posix.join(
                      assetsDir,
                      // `style.css` is hardcoded in Vite when CSS Code Splitting is disabled
                      originalFileNames.includes("style.css")
                        ? "style.css"
                        : "[name]-[hash][extname]",
                    ),
                },
                external: Object.keys(serverLibs),
                treeshake: {
                  // Manually mark useEffect as pure to have it removed from the SSR bundle
                  manualPureFunctions: ["useEffect"],
                },
                plugins: [
                  multiEntry(options.server?.outputFile ?? "server/index.js"),
                  // Only add the callback plugin in watch mode
                  config.build?.watch &&
                    options.watchCallback &&
                    buildSuccessful(options.watchCallback),
                ],
              },
            },
          },
        },

        experimental: {
          renderBuiltUrl(filename, { ssr, hostType }) {
            // In SSR, resolve the full path to the file in the server output directory
            if (ssr) {
              // In JS mode, resolve to the full output path
              if (hostType === "js") return path.posix.join(outputDir, filename);

              // In CSS mode, resolve to the relative path from the assets directory
              return path.posix.relative(assetsDir, filename);
            }
            return { relative: true };
          },
        },
      };
    },

    // Needed to run before Vite's default resolver
    enforce: "pre",
    resolveId(id, importer) {
      if (this.environment.name === "client" && id === "@jahia/javascript-modules-library") {
        this.error(
          `\n\tCannot import @jahia/javascript-modules-library in the client bundle\n\tin ${importer}\n\t${styleText("bgRedBright", "This module is only available on the server.")}`,
        );
      }
    },
  };

  /**
   * Maps source file (absolute path) to the value of `__filename` read by <Island>.
   *
   * Written by the client build, read by the SSR build.
   */
  const clientEntryFiles = new Map<string, string>();

  /** Reads the client build manifest from memory, and removes it from the output. */
  const clientManifest: Plugin = {
    name: "@jahia/vite-plugin:client-manifest",
    sharedDuringBuild: true,
    applyToEnvironment: (environment) => environment.name === "client",
    buildStart() {
      clientEntryFiles.clear();
    },
    generateBundle: {
      // Run after Vite's manifest plugin, which emits the manifest in `generateBundle`
      order: "post",
      handler(_, bundle) {
        const asset = bundle[manifestFileName];
        if (asset?.type !== "asset") return;
        const manifest = JSON.parse(String(asset.source)) as Manifest;
        for (const [src, chunk] of Object.entries(manifest)) {
          if (!chunk.isEntry) continue;
          clientEntryFiles.set(
            normalizePath(path.resolve(this.environment.config.root, src)),
            // Produce the
            path.posix.join(outputDir, chunk.file.replace(/\.js$/, "")),
          );
        }

        // Don't emit the manifest as a file on disk
        delete bundle[manifestFileName];
      },
    },
  };

  /** Inserts the client file names in the client components rendered server-side. */
  const serverFilenames = insertFilename(
    clientBaseDir,
    clientInputGlob,
    // Convert a client source filename into a production filename
    (id: string) => {
      if (!hashClientEntries) {
        return path.posix.join(
          outputDir,
          clientOutputDir,
          // Compute the relative path platform-specifically to support Windows
          path.relative(clientBaseDir, id),
        );
      }
      const filename = clientEntryFiles.get(id);
      if (!filename) {
        throw new Error(
          `No client build output found for ${id}. The client environment must be built before the SSR environment.`,
        );
      }
      return filename;
    },
  );

  return [main, clientManifest, serverFilenames];
}
