let pipelineInstance: any = null;
let isLoading = false;

export async function preloadModel(): Promise<void> {
  if (pipelineInstance || isLoading) return;
  isLoading = true;

  try {
    const { pipeline, env } = await import("@huggingface/transformers");
    const wasm = env.backends?.onnx?.wasm;
    if (wasm) {
      (wasm as any).numThreads = 1;
    }
    pipelineInstance = await pipeline(
      "feature-extraction",
      "Xenova/all-MiniLM-L6-v2",
    );

    console.log("✅ Semantic search model ready");
  } catch (err) {
    console.error("❌ Model preload failed:", err);
  } finally {
    isLoading = false;
  }
}

export function getModel(): any {
  return pipelineInstance;
}
