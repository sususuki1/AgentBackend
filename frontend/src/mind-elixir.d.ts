// src/mind-elixir.d.ts

declare module 'mind-elixir' {
  // 这为 MindElixir 类提供了最小的类型定义
  // 这样 TypeScript 就能识别它了
  export default class MindElixir {
    constructor(options: any);
    init(data: any): void;
    disableEdit(): void;
    destroy(): void;
    
    // 添加静态属性，以便在代码中使用
    static LEFT: number;
    static RIGHT: number;
    static SIDE: number;

    // 允许任何其他属性/方法，以免 TypeScript 报错
    [key: string]: any;
  }
}