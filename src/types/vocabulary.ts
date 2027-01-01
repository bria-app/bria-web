/** «¿Dijiste Levi's?»: a word that sounds almost like a brand. */
export interface Maybe {
  heard: string;
  meant: string;
}

export interface ShopWord {
  id: string;
  meant: string;
  /** How it is heard; empty when it is just a word the shop uses. */
  heard: string;
}

export interface Vocabulary {
  words: ShopWord[];
  /** Read from the column «Marca» of the inventory. */
  from_inventory: string[];
  common: string[];
}
