import { useCallback, useEffect, useRef } from "react";
import { requestSocialMediaObjectUrl } from "@/lib/socialMedia";
export function useSocialMediaUrls() {
  const urls = useRef(new Map<string,string>());
  const generation=useRef(0);
  useEffect(() => () => { generation.current++; for (const url of urls.current.values()) URL.revokeObjectURL(url); urls.current.clear(); }, []);
  return useCallback(async (path: string | null) => {
    if (!path) return null;
    const token=generation.current;
    const value=await requestSocialMediaObjectUrl(path);
    if (!value) return null;
    if (token!==generation.current) { URL.revokeObjectURL(value); return null; }
    const previous=urls.current.get(path);
    if (previous) URL.revokeObjectURL(previous);
    urls.current.set(path,value);
    return value;
  }, []);
}
