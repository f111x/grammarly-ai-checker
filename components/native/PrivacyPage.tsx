// The privacy page: this site's policy copy, its sections in the approved order.
import LegalShell from "@/components/legal/LegalShell";
import type { NativeRouteProps } from "./registry";

export default function PrivacyPage(props: NativeRouteProps) {
  return <LegalShell {...props} />;
}
