// The terms page: this site's terms copy, its sections in the approved order.
import LegalShell from "@/components/legal/LegalShell";
import type { NativeRouteProps } from "./registry";

export default function TermsPage(props: NativeRouteProps) {
  return <LegalShell {...props} />;
}
