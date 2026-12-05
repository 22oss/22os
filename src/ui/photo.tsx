"use client";

import Image from "next/image";
import { fitSize, PHOTO } from "@/domain/photo";

const API = process.env.NEXT_PUBLIC_SUPABASE_URL;

/** 저장소에 올린 사진의 공개 주소 */
export const photoSrc = (path: string) => `${API}/storage/v1/object/public/photos/${path}`;

/**
 * 휴대폰 사진(수 MB)을 긴 쪽 1280px 안쪽의 JPEG로 줄인다. 사진의 회전 정보는 브라우저가 반영한다.
 * 브라우저가 열지 못하는 형식이면 원본을 그대로 돌려주고, 올릴 수 있는지는 checkPhotoFile이 가린다.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = fitSize(bitmap.width, bitmap.height, PHOTO.maxSide);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const g = canvas.getContext("2d");
    if (!g) return file;
    // 투명한 PNG가 검게 나오지 않도록 흰 바탕에 그린다
    g.fillStyle = "#fff";
    g.fillRect(0, 0, width, height);
    g.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    return blob ?? file;
  } catch {
    return file;
  }
}

/**
 * 메뉴나 리뷰의 작은 사진. 화면에서 이미 줄여 올렸으므로 Vercel의 이미지 변환을 거치지 않는다(무료 플랜의 변환 횟수를 아끼려고).
 * 크기는 className으로 정한다.
 */
export function Thumb({ path, alt, className = "" }: { path: string; alt: string; className?: string }) {
  return <Image src={photoSrc(path)} alt={alt} width={160} height={160} unoptimized className={`shrink-0 rounded-xl bg-canvas object-cover ${className}`} />;
}
