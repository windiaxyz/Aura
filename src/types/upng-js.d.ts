declare module "upng-js" {
  export interface DecodedImage {
    width: number;
    height: number;
    depth: number;
    ctype: number;
    frames: unknown[];
    tabs: Record<string, unknown>;
    data: Uint8Array;
  }

  /** Decode a PNG buffer into UPNG's intermediate representation. */
  export function decode(buffer: ArrayBuffer | Uint8Array): DecodedImage;

  /** Convert decoded image (any color type) into an array of RGBA8 frame buffers. */
  export function toRGBA8(image: DecodedImage): ArrayBuffer[];

  const UPNG: {
    decode: typeof decode;
    toRGBA8: typeof toRGBA8;
  };
  export default UPNG;
}
