import * as monaco from 'monaco-editor';

let tsConfigured = false;

export function registerReactTSProvider(): void {
  if (tsConfigured) return;
  tsConfigured = true;

  monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
    target: monaco.languages.typescript.ScriptTarget.ES2020,
    module: monaco.languages.typescript.ModuleKind.ESNext,
    moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
    jsx: monaco.languages.typescript.JsxEmit.ReactJSX,
    allowJs: true,
    allowNonTsExtensions: true,
    esModuleInterop: true,
  });

  monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
    noSemanticValidation: false,
    noSyntaxValidation: false,
  });

  const ambientDefs = `
declare module 'react' {
  export function useState<T>(initial: T | (() => T)): [T, (next: T | ((prev: T) => T)) => void];
  export function useEffect(effect: () => void | (() => void), deps?: unknown[]): void;
  export function useMemo<T>(factory: () => T, deps: unknown[]): T;
  export function useRef<T>(initial: T): { current: T };
  export default { useState, useEffect, useMemo, useRef };
}
declare module 'axios' {
  interface AxiosResponse<T = any> { data: T; status: number; }
  interface AxiosInstance {
    get<T = any>(url: string, config?: any): Promise<AxiosResponse<T>>;
    post<T = any>(url: string, data?: any, config?: any): Promise<AxiosResponse<T>>;
    put<T = any>(url: string, data?: any, config?: any): Promise<AxiosResponse<T>>;
    delete<T = any>(url: string, config?: any): Promise<AxiosResponse<T>>;
  }
  const axios: AxiosInstance;
  export default axios;
}
declare module 'react-router-dom' {
  export function BrowserRouter(props: { children?: any }): any;
  export function Routes(props: { children?: any }): any;
  export function Route(props: { path: string; element: any }): any;
  export function Navigate(props: { to: string; replace?: boolean }): any;
  export function Link(props: { to: string; children?: any }): any;
  export function useNavigate(): (to: string) => void;
  export function useParams<T = Record<string, string>>(): T;
}
`;

  monaco.languages.typescript.javascriptDefaults.addExtraLib(ambientDefs, 'ts:webtech-react-env.d.ts');
}
