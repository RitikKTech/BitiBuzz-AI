import { NextRequest, NextResponse } from 'next/server';
import Replicate from 'replicate';

const replicate = new Replicate({ auth: process.env.REPLICATE_API_TOKEN });

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const files = formData.getAll('photos') as File[];
    
    if (files.length === 0) return NextResponse.json({ message: "No files" }, { status: 400 });

    const videoUrls: string[] = [];
    console.log(`🚀 AI Generation Started for ${files.length} photos...`);

    for (const file of files) {
        const arrayBuffer = await file.arrayBuffer();
        const base64Data = Buffer.from(arrayBuffer).toString('base64');
        const mimeType = file.type;
        const dataUri = `data:${mimeType};base64,${base64Data}`;

        console.log(`🎬 Sending to Replicate: ${file.name}`);

        const output = await replicate.run("minimax/video-01", {
            input: { 
                first_frame_image: dataUri,
                prompt: "Cinematic product showcase, slow motion, 4k, high quality advertising style" 
            }
        });

        // Smart Link Extractor
        let finalUrl = "";
        if (typeof output === 'string') {
            finalUrl = output;
        } else if (Array.isArray(output) && output.length > 0) {
            finalUrl = output[0];
        } else {
            finalUrl = String(output);
        }

        console.log(`✅ Video Generated: ${finalUrl}`);
        videoUrls.push(finalUrl);
    }

    return NextResponse.json({ videoUrls });

  } catch (error: any) {
    console.error("💥 AI Error:", error);
    // 402 Error = Payment Required
    if (String(error).includes('402')) {
        return NextResponse.json({ message: "Free Quota Expired! New API Key needed." }, { status: 402 });
    }
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}