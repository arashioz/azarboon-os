import { Platform } from "react-native";
import type { PickedImage } from "./api-products";

/** در وب باید Blob/File واقعی باشد؛ در native همان شیء uri. */
export async function appendPickedFile(
  form: FormData,
  field: string,
  picked: PickedImage,
): Promise<void> {
  if (Platform.OS === "web") {
    const res = await fetch(picked.uri);
    const blob = await res.blob();
    const type =
      picked.type?.trim() || blob.type || "application/octet-stream";
    const file = new File([blob], picked.name || "upload.bin", { type });
    form.append(field, file);
    return;
  }
  form.append(
    field,
    {
      uri: picked.uri,
      name: picked.name,
      type: picked.type,
    } as unknown as Blob,
  );
}

export async function appendPickedFiles(
  form: FormData,
  field: string,
  files: PickedImage[],
): Promise<void> {
  for (const f of files) {
    await appendPickedFile(form, field, f);
  }
}