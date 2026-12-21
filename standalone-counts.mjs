// Standalone downloads must not contain the web consent UI or transport.
export const omitCounts = {
  name: "offline-no-counts",
  setup(build) {
    build.onResolve({ filter: /^\.\/play-counts\.js$/ }, () => ({
      path: "disabled",
      namespace: "offline",
    }));
    build.onLoad({ filter: /.*/, namespace: "offline" }, () => ({
      contents:
        "export function newRun(){} export function firstInput(){} export function completeRun(){} export function shared(){}",
    }));
  },
};
