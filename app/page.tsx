'use client';
import { useState } from 'react';

export default function Home() {
  const [photos, setPhotos] = useState<File[]>([]);
  const [status, setStatus] = useState<string>('');
  const [videoUrls, setVideoUrls] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [isMerging, setIsMerging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      if (filesArray.length > 3) {
        alert("Sirf 3 Photos allow hain!");
        setPhotos(filesArray.slice(0, 3));
      } else {
        setPhotos(filesArray);
      }
      setStatus('');
      setVideoUrls([]); 
    }
  };

  const handleAnimate = async () => {
    if (photos.length === 0) return alert("Pehle 3 Photos select karo boss!");
    
    setLoading(true);
    setStatus(`🎬 3 Photos se Video bana raha hu... (Time lagega ~2-3 min)`);
    setVideoUrls([]);

    const formData = new FormData();
    photos.forEach((photo) => {
      formData.append('photos', photo);
    });

    try {
      const res = await fetch('/api/animate-ad', { method: 'POST', body: formData });
      const data = await res.json();
      
      if (res.ok) {
        if (data.videoUrls && Array.isArray(data.videoUrls)) {
            setStatus(`✅ Clips Ready! Ab neeche 'Merge' button dabao.`);
            setVideoUrls(data.videoUrls);
        }
      } else {
        setStatus(`❌ Error: ${data.message}`);
      }
    } catch (error) {
      setStatus('❌ Network Error: Server connect nahi ho raha');
    } finally {
      setLoading(false);
    }
  };

  const handleMerge = async () => {
    if (videoUrls.length < 2) return alert("Kam se kam 2 videos chahiye merge karne ke liye!");
    
    setIsMerging(true);
    setStatus('🔗 Clips ko jod raha hu... (Bas 10-15 second)');

    try {
      const response = await fetch('/api/merge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoUrls }), 
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `bitibuzz_final_ad.mp4`;
        document.body.appendChild(a);
        a.click();
        
        setStatus('🎉 Badhai ho! Final Video Download ho gayi!');
      } else {
        setStatus('❌ Merge Failed. Dobara try karo.');
      }
    } catch (error) {
      console.error(error);
      setStatus('❌ Merge Error');
    } finally {
      setIsMerging(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-4 md:p-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-8 text-center pt-10">
        
        <h1 className="text-5xl font-extrabold bg-gradient-to-r from-purple-400 to-pink-600 text-transparent bg-clip-text">
          BitiBuzz AI
        </h1>
        {/* Fixed Line Below: -> hata kar &rarr; kar diya */}
        <p className="text-gray-400 text-lg">Upload 3 Photos &rarr; Get 15s Viral Ad</p>

        {/* Upload Box */}
        <div className="border-2 border-dashed border-gray-700 rounded-2xl p-10 bg-gray-900/50 hover:border-purple-500 transition-colors">
          <input type="file" multiple accept="image/*" onChange={handleFileChange} className="hidden" id="file-upload" />
          <label htmlFor="file-upload" className="cursor-pointer block">
            <div className="text-4xl mb-2">📸</div>
            <span className="text-xl font-bold text-purple-300">
              {photos.length > 0 ? `${photos.length} Photos Selected` : "Click to Upload 3 Photos"}
            </span>
          </label>
        </div>

        {/* Generate Button */}
        <button
          onClick={handleAnimate}
          disabled={loading || photos.length === 0}
          className={`w-full py-4 rounded-xl text-xl font-bold transition-all ${
            loading ? 'bg-gray-800 cursor-not-allowed text-gray-400' : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:shadow-lg hover:scale-[1.02]'
          }`}
        >
          {loading ? '✨ AI Video Bana Raha Hai (Wait)...' : '🚀 Generate Clips (Step 1)'}
        </button>

        {/* Status Bar */}
        {status && (
          <div className={`p-4 rounded-lg font-medium ${status.includes('Error') ? 'bg-red-900/50' : 'bg-green-900/50'}`}>
            {status}
          </div>
        )}

        {/* Merge Button */}
        {videoUrls.length > 1 && (
            <button
                onClick={handleMerge}
                disabled={isMerging}
                className={`w-full py-4 rounded-xl font-bold text-lg transition-all animate-bounce ${
                    isMerging ? 'bg-gray-700' : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-500/50 shadow-lg'
                }`}
            >
                {isMerging ? '⏳ Jod raha hu...' : '🎬 Merge All & Download (Step 2)'}
            </button>
        )}

        {/* Video Previews */}
        {videoUrls.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {videoUrls.map((url, index) => (
              <div key={index} className="rounded-xl overflow-hidden border border-gray-800 bg-black">
                 <div className="bg-gray-900 px-3 py-1 text-xs text-gray-400 text-left">Clip {index + 1}</div>
                 <video src={url} controls loop className="w-full h-40 object-cover" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}