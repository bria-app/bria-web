import type { Maybe } from "./vocabulary";

/** A product of the inventory offered to pick. `price` is empty when the shop has not set one. */
export interface ProductOption {
  id: string;
  name: string;
  price: string;
  stock: number;
}

/** Something that came, as bria understood it. `options`: which product it can be; none, it is new. */
export interface Arrival {
  said: string;
  quantity: number | null;
  /** What each one cost and will be sold for; empty when it was not said. */
  cost?: string;
  price?: string;
  options: ProductOption[];
  maybe?: Maybe | null;
}
