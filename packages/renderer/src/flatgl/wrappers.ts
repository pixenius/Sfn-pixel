import type { RendererSurface, Size } from "@sfn-ink-suite/contracts";
import type { FlatGlSurface } from "./types";

function fallbackCanvasElement(): HTMLCanvasElement {
  if (typeof document !== "undefined") {
    return document.createElement("canvas");
  }

  return {} as HTMLCanvasElement;
}

export class FlatGlSurfaceWrapper implements RendererSurface {
  constructor(private readonly surface: FlatGlSurface, initialSize?: Size) {
    this.element = surface.element ?? fallbackCanvasElement();
    this.size = {
      width: initialSize?.width ?? surface.width ?? 0,
      height: initialSize?.height ?? surface.height ?? 0,
    };
  }

  readonly element: HTMLCanvasElement;

  size: Size;

  setContainer(element: HTMLElement): void {
    this.surface.setContainer?.(element);
  }

  unsetContainer(): void {
    this.surface.unsetContainer?.();
  }

  resize(size: Size): void {
    this.size = size;
    this.surface.resize?.(size.width, size.height);
  }

  readPixels(x: number, y: number, width?: number, height?: number): Uint8Array {
    const resolvedWidth = width ?? this.size.width;
    const resolvedHeight = height ?? this.size.height;
    return this.surface.readPixels?.(x, y, resolvedWidth, resolvedHeight) ?? new Uint8Array();
  }

  destroy(): void {
    if (this.surface.destroy) {
      this.surface.destroy();
      return;
    }

    this.surface._destroy?.();
  }
}
