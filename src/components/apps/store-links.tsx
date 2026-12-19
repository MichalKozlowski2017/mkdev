import type { MobileApp } from "@/lib/content";
import { buttonClass } from "@/components/site/styles";

export function StoreLinks({
  googlePlayUrl,
  appStoreUrl,
}: Pick<MobileApp, "googlePlayUrl" | "appStoreUrl">) {
  if (!googlePlayUrl && !appStoreUrl) return null;

  return (
    <div className="flex flex-wrap gap-3">
      {googlePlayUrl ? (
        <a href={googlePlayUrl} target="_blank" rel="noopener noreferrer" className={buttonClass}>
          Google Play
        </a>
      ) : null}
      {appStoreUrl ? (
        <a href={appStoreUrl} target="_blank" rel="noopener noreferrer" className={buttonClass}>
          App Store
        </a>
      ) : null}
    </div>
  );
}
