import type { DemoCatalog } from "../types";
import { AVRUPA } from "./avrupa";
import { BALAYI_LUKS } from "./balayi-luks";
import { DENIZ_TEKNE } from "./deniz-tekne";
import { GASTRONOMI } from "./gastronomi";
import { KARADENIZ_KAFKASYA } from "./karadeniz-kafkasya";
import { KARMA_CATALOG } from "./karma";
import { KAYAK_KIS } from "./kayak-kis";
import { KULTUR_YURTICI } from "./kultur-yurtici";
import { SAFARI_AFRIKA } from "./safari-afrika";
import { TREKKING_DOGA } from "./trekking-doga";
import { UZAK_DOGU } from "./uzak-dogu";

export const ALL_CATALOGS: DemoCatalog[] = [
  KARMA_CATALOG,
  KULTUR_YURTICI,
  TREKKING_DOGA,
  UZAK_DOGU,
  AVRUPA,
  KARADENIZ_KAFKASYA,
  DENIZ_TEKNE,
  KAYAK_KIS,
  BALAYI_LUKS,
  SAFARI_AFRIKA,
  GASTRONOMI,
];

/** The catalog for a category id; falls back to the mixed one so a stale id never breaks a demo. */
export function getCatalog(id: string): DemoCatalog {
  return ALL_CATALOGS.find((catalog) => catalog.id === id) ?? KARMA_CATALOG;
}
