/** Reads a barcode from a video: with the browser's own reader, or with ZXing where there is none (iPhone). */

export interface BarcodeReader {
  read(video: HTMLVideoElement): Promise<string | null>;
}

interface NativeDetector {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}
type NativeCtor = (new (opts: { formats: string[] }) => NativeDetector) & { getSupportedFormats?: () => Promise<string[]> };

const FORMATS = ["qr_code", "ean_13", "ean_8", "code_128", "code_39", "upc_a", "upc_e", "itf"];
/** Enough to tell the bars apart; more only makes it slower. */
const MAX_WIDTH = 960;

export async function barcodeReader(): Promise<BarcodeReader> {
  const Native = (window as unknown as { BarcodeDetector?: NativeCtor }).BarcodeDetector;
  if (Native) {
    // Some browsers have the class but no reader behind it.
    const has = (await Native.getSupportedFormats?.().catch(() => [])) ?? FORMATS;
    const formats = FORMATS.filter((f) => has.includes(f));
    if (formats.includes("ean_13")) {
      const detector = new Native({ formats });
      return { read: async (video) => (await detector.detect(video)).find((c) => c.rawValue)?.rawValue ?? null };
    }
  }
  return zxingReader();
}

async function zxingReader(): Promise<BarcodeReader> {
  const { BarcodeFormat: F, BinaryBitmap, DecodeHintType, HybridBinarizer, MultiFormatReader, RGBLuminanceSource } = await import("@zxing/library");
  const reader = new MultiFormatReader();
  reader.setHints(
    new Map<number, unknown>([
      [DecodeHintType.POSSIBLE_FORMATS, [F.QR_CODE, F.EAN_13, F.EAN_8, F.CODE_128, F.CODE_39, F.UPC_A, F.UPC_E, F.ITF]],
      [DecodeHintType.TRY_HARDER, true],
    ]) as never,
  );
  const canvas = document.createElement("canvas");
  const ink = canvas.getContext("2d", { willReadFrequently: true });
  return {
    read: async (video) => {
      if (!ink || !video.videoWidth) return null;
      const scale = Math.min(1, MAX_WIDTH / video.videoWidth);
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      ink.drawImage(video, 0, 0, canvas.width, canvas.height);
      const { data } = ink.getImageData(0, 0, canvas.width, canvas.height);
      const grey = new Uint8ClampedArray(canvas.width * canvas.height);
      for (let i = 0; i < grey.length; i++) grey[i] = (data[i * 4] + 2 * data[i * 4 + 1] + data[i * 4 + 2]) >> 2;
      try {
        return reader.decodeWithState(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(grey, canvas.width, canvas.height)))).getText();
      } catch {
        return null; // no code in this frame
      }
    },
  };
}
