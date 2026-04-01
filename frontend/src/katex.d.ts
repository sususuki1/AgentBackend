
// src/katex.d.ts

declare module 'katex/dist/contrib/auto-render' {
  /**
   * 这是一个可选的配置对象，我们在这里使用 any 类型来简化，
   * 因为我们只需要让 TypeScript 知道这个函数存在即可。
   */
  interface AutoRenderOptions {
    delimiters?: { left: string; right: string; display: boolean; }[];
    throwOnError?: boolean;
    // ... 其他可能的选项
  }

  /**
   * 声明 renderMathInElement 函数，它接受一个 HTML 元素和可选的配置。
   */
  export default function renderMathInElement(
    element: HTMLElement,
    options?: AutoRenderOptions
  ): void;
}