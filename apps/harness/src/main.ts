import { HarnessUi } from "./ui";
import { loadRecoveredFlatGlRuntime } from "./flatgl-runtime";

async function main(): Promise<void> {
  const root = document.querySelector<HTMLElement>("#app");
  if (!root) {
    throw new Error("Missing #app root");
  }

  const runtime = await loadRecoveredFlatGlRuntime();
  new HarnessUi({
    root,
    runtimeReport: runtime.report,
    flatGlCore: runtime.core,
  }).mount();
}

main().catch((error) => {
  const root = document.querySelector<HTMLElement>("#app");
  if (root) {
    root.innerHTML = `<pre>${error instanceof Error ? error.message : String(error)}</pre>`;
  }
  throw error;
});
