// Photos are redrawn on a canvas before upload. That drops EXIF data (camera, time, GPS location)
// and shrinks large phone photos, which matters on slow 4G.
import type { Id } from "#convex/_generated/dataModel.js";

const MAX_SIDE = 1600;

export const cleanPhoto = async (file: File): Promise<Blob> => {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't read the photo"))), "image/jpeg", 0.85),
  );
};

/** Uploads a cleaned photo to the URL from photos.uploadUrl and returns its storage id. */
export const uploadPhoto = async (uploadUrl: string, file: File): Promise<Id<"_storage">> => {
  const blob = await cleanPhoto(file);
  const res = await fetch(uploadUrl, { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: blob });
  return ((await res.json()) as { storageId: Id<"_storage"> }).storageId;
};
