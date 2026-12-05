// 메뉴 사진과 리뷰 사진. 화면에서 줄인 뒤 저장소(Supabase Storage)의 photos 버킷에 올린다.
// 경로의 앞부분이 쓰기 권한을 정한다(supabase/migrations/20261204235824_photos.sql):
// menu/<가게 id>/… 는 그 가게를 맡은 사업주와 총관리자, review/<계정 id>/… 는 그 계정 본인만 올린다.

export const PHOTO = {
  /** 저장소가 받는 가장 큰 파일 (5MB) */
  maxBytes: 5 * 1024 * 1024,
  /** 저장소가 받는 형식 */
  types: ["image/jpeg", "image/png", "image/webp"],
  /** 줄일 때 긴 쪽의 길이(px) */
  maxSide: 1280,
  /** 리뷰 하나에 붙이는 사진 수 */
  perReview: 3,
};

/** 고른 파일들을 받을 수 있는가. 안 되면 보여 줄 이유. 파일 크기는 줄인 뒤에 checkPhotoFile로 본다. */
export function checkPhotoPick(files: { type: string }[], max: number): string | null {
  if (files.length > max) return `사진은 ${max}장까지 올릴 수 있습니다.`;
  if (files.some((f) => !f.type.startsWith("image/"))) return "사진 파일만 올릴 수 있습니다.";
  return null;
}

/** 줄인 사진을 저장소에 올려도 되는가 */
export function checkPhotoFile(file: { type: string; size: number }): string | null {
  if (!PHOTO.types.includes(file.type)) return "이 형식의 사진은 올릴 수 없습니다. JPG나 PNG 사진을 골라 주세요.";
  if (file.size > PHOTO.maxBytes) return "사진이 너무 큽니다. 5MB보다 작은 사진을 골라 주세요.";
  return null;
}

/** 긴 쪽이 max를 넘지 않게 비율대로 줄인 크기. 이미 작으면 그대로 둔다. */
export function fitSize(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/**
 * 저장소 안의 경로. 올릴 때마다 새 id를 붙인다.
 * 같은 이름에 덮어쓰면 공개 주소가 캐시되어 옛 사진이 보일 수 있어서다.
 */
export const photoPath = (kind: "menu" | "review", folder: string, id: string, type: string) => `${kind}/${folder}/${id}.${EXT[type] ?? "jpg"}`;
