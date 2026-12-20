import "react";

type ElementoCakto = { children?: React.ReactNode } & Record<string, unknown>;

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "cakto-upsell-buttons": ElementoCakto;
      "cakto-upsell-accept": ElementoCakto;
      "cakto-upsell-reject": ElementoCakto;
    }
  }
}
