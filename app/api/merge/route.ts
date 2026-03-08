import { NextRequest, NextResponse } from 'next/server';
import ffmpeg from 'fluent-ffmpeg';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import os from 'os';

// 🛠️ WINDOWS PATH FIX:
// Hum automatic path par bharosa nahi karenge. Hum manually path banayenge.
const ffmpegPath = path.join(process.cwd(), 'node_modules', 'ffmpeg-static', 'ffmpeg.exe');

// Check karte hain ki file asliyat mein wahan hai ya nahi
if (fs.existsSync(ffmpegPath)) {
    ffmpeg.setFfmpegPath(ffmpegPath);
    console.log("✅ FFmpeg linked successfully at:", ffmpegPath);
} else {
    // Agar node_modules mein nahi mila, to fallback try karte hain
    console.log("⚠️ FFmpeg binary not found in node_modules, trying default import...");
    const fallbackPath = require('ffmpeg-static');
    ffmpeg.setFfmpegPath(fallbackPath);
}

export async function POST(req: NextRequest) {
  const tempFiles: string[] = [];
  const tempDir = os.tmpdir();
  const outputFileName = `final_ad_${Date.now()}.mp4`;
  const outputPath = path.join(tempDir, outputFileName);

  try {
    const { videoUrls } = await req.json();

    if (!videoUrls || videoUrls.length < 2) {
      return NextResponse.json({ message: "Need at least 2 videos" }, { status: 400 });
    }

    console.log("⬇️ Downloading clips...");

    // 1. Download Clips
    for (let i = 0; i < videoUrls.length; i++) {
        const filePath = path.join(tempDir, `clip_${i}_${Date.now()}.mp4`);
        
        // Timeout badha diya taaki slow net pe fail na ho
        const response = await axios({ 
            method: 'GET', 
            url: videoUrls[i], 
            responseType: 'stream',
            timeout: 20000 
        });
        
        const writer = fs.createWriteStream(filePath);
        response.data.pipe(writer);

        await new Promise((resolve, reject) => {
            writer.on('finish', resolve);
            writer.on('error', reject);
        });
        tempFiles.push(filePath);
    }

    // 2. Merge Videos
    console.log("🎬 Stitching videos...");
    await new Promise((resolve, reject) => {
        let command = ffmpeg();
        tempFiles.forEach(file => command = command.input(file));
        
        command
            .on('error', (err) => {
                console.error("FFmpeg Error:", err);
                reject(err);
            })
            .on('end', () => resolve(true))
            .mergeToFile(outputPath, tempDir);
    });

    // 3. Send Response
    const finalVideoBuffer = fs.readFileSync(outputPath);

    // Cleanup
    tempFiles.forEach(f => { try { fs.unlinkSync(f) } catch(e){} });
    try { fs.unlinkSync(outputPath) } catch(e){}

    return new NextResponse(finalVideoBuffer, {
        headers: {
            'Content-Type': 'video/mp4',
            'Content-Disposition': 'attachment; filename="bitibuzz_final.mp4"'
        }
    });

  } catch (error: any) {
    console.error("❌ Critical Merge Error:", error);
    // Error aane par bhi safai kar dete hain
    tempFiles.forEach(f => { try { fs.unlinkSync(f) } catch(e){} });
    return NextResponse.json({ message: "Merge Failed", error: error.message }, { status: 500 });
  }
}