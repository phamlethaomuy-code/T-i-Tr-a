import heroLunchSpreadImg from '../assets/images/hero_luxury_lunch_spread_1795575790630.jpg';
import heroArchSpreadImg from '../assets/images/hero_arch_spread_1795578852517.jpg';
import chiaroscuroBowlImg from '../assets/images/chiaroscuro_ceramic_bowl_1795578852701.jpg';
import brandStoryKitchenImg from '../assets/images/brand_story_kitchen_1795575791158.jpg';
import comGaTeriyakiImg from '../assets/images/com_ga_teriyaki_bowl_1795575788385.jpg';
import comCaHoiHealthyImg from '../assets/images/com_ca_hoi_healthy_1795575790573.jpg';

export const EDITORIAL_ASSETS = {
  heroSpread: heroLunchSpreadImg,
  heroArchSpread: heroArchSpreadImg,
  chiaroscuroBowl: chiaroscuroBowlImg,
  brandKitchen: brandStoryKitchenImg,
  teriyakiBowl: comGaTeriyakiImg,
  salmonBowl: comCaHoiHealthyImg,
};

export const DISH_IMAGE_MAP: Record<number, string> = {
  1: '/assets/images/com_ga_sot_tieu_1793112548727.jpg',
  2: '/assets/images/com_suon_nuong_1793112602742.jpg',
  3: '/assets/images/ca_kho_to_1793112646720.jpg',
  4: '/assets/images/com_ga_xe_1793112670730.jpg',
  5: '/assets/images/dau_hu_kho_nam_1793112686996.jpg',
  6: '/assets/images/bo_luc_lac_1793112709293.jpg',
  7: '/assets/images/bun_bo_hue_1793112741274.jpg',
  8: '/assets/images/mi_xao_gion_1793112771893.jpg',
  9: '/assets/images/canh_rong_bien_1793112796182.jpg',
  10: comGaTeriyakiImg,
  11: comCaHoiHealthyImg,
};

export function resolveDishImage(id: number, imageUrl?: string): string {
  if (id === 10) return comGaTeriyakiImg;
  if (id === 11) return comCaHoiHealthyImg;
  if (imageUrl && !imageUrl.startsWith('/src/assets/')) return imageUrl;
  return DISH_IMAGE_MAP[id] || '/assets/images/com_ga_sot_tieu_1793112548727.jpg';
}
