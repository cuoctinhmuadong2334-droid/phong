// Narration for the ChAlphaFortigel video. Seconds from the start of the video.
// The times are estimates of a natural read (~19 s); when the recording arrives, put it in
// public/chalpha/voice/, set FORTIGEL_VOICE_FILE and update the times to match the audio.
import type { Cue } from "./voiceover";

export const FORTIGEL_VOICE_FILE: string | null = null; // e.g. "chalpha/voice/fortigel.mp3"

export const FORTIGEL_CUES: Cue[] = [
  {
    text: "Đây là collagen chuyên biệt cho sụn khớp nhập khẩu nguyên hộp từ Đức.",
    start: 0.2,
    end: 4.5,
    keywords: ["collagen chuyên biệt", "sụn khớp", "từ Đức."],
  },
  {
    text: "Mỗi ống chứa chuẩn 5.000mg FORTIGEL®, hỗ trợ tái tạo màng sụn.",
    start: 4.8,
    end: 9.3,
    keywords: ["5.000mg FORTIGEL®,", "tái tạo màng sụn."],
  },
  {
    text: "Kích thích tự sản sinh collagen type II tự nhiên.",
    start: 9.6,
    end: 12.7,
    keywords: ["collagen type II", "tự nhiên."],
  },
  {
    text: "Hãng còn mix thêm vỏ quả tầm xuân dập tắt sưng viêm cực êm, không lo ngại đau dạ dày.",
    start: 13.0,
    end: 18.6,
    keywords: ["vỏ quả tầm xuân", "dập tắt sưng viêm", "không lo ngại đau dạ dày."],
  },
];
