import { createElement, forwardRef, type ReactNode } from "react";

/**
 * Three.js elements for React Three Fiber that drop DOM-only `data-*`
 * attributes (added by the preview's source tagger) before they reach Three,
 * which would otherwise read them as nested properties and crash.
 */
type ThreeProps = Record<string, unknown> & { children?: ReactNode };
const cache = new Map<string, unknown>();
const element = (tag: string) => {
  if (!cache.has(tag)) {
    const Component = forwardRef<unknown, ThreeProps>((props, ref) => {
      const clean: Record<string, unknown> = {};
      for (const key in props) if (!key.startsWith("data-")) clean[key] = props[key];
      return createElement(tag, { ...clean, ref });
    });
    Component.displayName = `T.${tag}`;
    cache.set(tag, Component);
  }
  return cache.get(tag);
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const T = new Proxy({} as Record<string, any>, { get: (_target, tag: string) => element(tag) });

/** Same data-attribute stripping for library 3D components such as drei's Line or OrbitControls. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function threeSafe<P>(Component: any) {
  const Safe = forwardRef<unknown, P & Record<string, unknown>>((props, ref) => {
    const clean: Record<string, unknown> = {};
    for (const key in props) if (!key.startsWith("data-")) clean[key] = (props as Record<string, unknown>)[key];
    return createElement(Component, { ...clean, ref });
  });
  Safe.displayName = `Safe(${Component.displayName ?? Component.name ?? "Three"})`;
  return Safe;
}
