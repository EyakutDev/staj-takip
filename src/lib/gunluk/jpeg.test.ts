import { describe, expect, it } from "vitest";
import { jpegOku } from "./jpeg";

const bolum = (isaret: number, govde: number[]) => [0xff, isaret, (govde.length + 2) >> 8, (govde.length + 2) & 0xff, ...govde];
const exif = bolum(0xe1, [...Buffer.from("Exif\0\0GPS-konum")]);
const sof = bolum(0xc0, [8, 0x01, 0xe0, 0x02, 0x80, 3, 1, 0x11, 0, 2, 0x11, 1, 3, 0x11, 1]);
const tarama = [...bolum(0xda, [3, 1, 0, 2, 0x11, 3, 0x11, 0, 0x3f, 0]), 1, 2, 3, 0xff, 0xd9];
const jpeg = Buffer.from([0xff, 0xd8, ...bolum(0xe0, [...Buffer.from("JFIF\0"), 1, 1, 0, 0, 1, 0, 1, 0, 0]), ...exif, ...sof, ...tarama]);

describe("JPEG denetimi", () => {
  it("boyutu okur, EXIF'i atar, görüntü verisine dokunmaz", () => {
    const j = jpegOku(jpeg)!;
    expect([j.en, j.boy]).toEqual([640, 480]);
    expect(j.veri.includes(Buffer.from("GPS-konum"))).toBe(false);
    expect(j.veri.includes(Buffer.from("JFIF"))).toBe(true);
    expect(j.veri.subarray(-5)).toEqual(Buffer.from([1, 2, 3, 0xff, 0xd9]));
    expect(j.veri.length).toBe(jpeg.length - exif.length);
  });
  it("bitişten sonra eklenmiş veriyi atar", () => {
    const j = jpegOku(Buffer.concat([jpeg, Buffer.from("MotionPhoto-video")]))!;
    expect(j.veri.includes(Buffer.from("MotionPhoto"))).toBe(false);
    expect(j.veri.subarray(-2)).toEqual(Buffer.from([0xff, 0xd9]));
  });
  it("JPEG olmayanı ve bozuğu reddeder", () => {
    expect(jpegOku(jpeg.subarray(0, -2))).toBeNull();
    expect(jpegOku(Buffer.from("%PDF-1.7"))).toBeNull();
    expect(jpegOku(Buffer.from([0x89, 0x50, 0x4e, 0x47]))).toBeNull();
    expect(jpegOku(jpeg.subarray(0, 30))).toBeNull();
    expect(jpegOku(Buffer.from([0xff, 0xd8, ...tarama]))).toBeNull();
  });
});
