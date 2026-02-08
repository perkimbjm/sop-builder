
import { GoogleGenAI, Type } from "@google/genai";
import { SOPType, SOPData } from "../types";

export const generateSOP = async (
  apiKey: string,
  description: string, 
  type: SOPType, 
  orgName: string, 
  orgUnit: string
): Promise<SOPData> => {
  const ai = new GoogleGenAI({ apiKey });
  
  const contextText = type === SOPType.GOVERNMENT 
    ? `Instansi: ${orgName}, Unit Kerja: ${orgUnit}`
    : `Perusahaan: ${orgName}, Sektor Usaha: ${orgUnit}`;

  const systemInstruction = type === SOPType.GOVERNMENT 
    ? "Anda adalah pakar penyusunan SOP Pemerintahan sesuai standar Kemenpan-RB (Matriks Pelaksana Mutu Baku). Buatlah SOP yang detail dengan pembagian peran yang jelas."
    : "Anda adalah konsultan manajemen proses bisnis senior. Buatlah SOP Perusahaan yang efisien dengan pembagian tanggung jawab antar fungsi yang jelas.";

  const prompt = `Buatlah SOP komprehensif untuk ${contextText} mengenai proses berikut: "${description}". 
  
  Ketentuan Khusus:
  1. Identifikasi semua peran (Pelaksana) yang terlibat dan masukkan ke dalam array 'actors'. Pastikan jabatan yang digunakan relevan dengan konteks ${orgName}.
  2. SOP harus terdiri dari urutan langkah logis.
  3. Setiap langkah harus memiliki: 
     - nomor urut (stepNumber)
     - nama aktivitas (activity)
     - penanggung jawab (responsible - HARUS dipilih dari salah satu nama di array 'actors')
     - persyaratan/kelengkapan (requirements - apa yang dibutuhkan untuk memulai langkah ini)
     - durasi estimasi (duration)
     - output (hasil akhir langkah)
     - keterangan/deskripsi singkat (description)
  4. Tandai titik keputusan (isDecision: true) dan alur balik ke nomor tahap tertentu (decisionNoTarget) jika alurnya memerlukan verifikasi/validasi yang bisa gagal.
  5. Gunakan Bahasa Indonesia formal dan standar profesional.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        thinkingConfig: { thinkingBudget: 2000 },
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            objective: { type: Type.STRING },
            actors: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "Daftar semua jabatan/peran yang terlibat dalam SOP ini"
            },
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  stepNumber: { type: Type.INTEGER },
                  activity: { type: Type.STRING },
                  responsible: { type: Type.STRING },
                  requirements: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  output: { type: Type.STRING },
                  description: { type: Type.STRING },
                  isDecision: { type: Type.BOOLEAN },
                  decisionNoTarget: { type: Type.INTEGER }
                },
                required: ["id", "stepNumber", "activity", "responsible", "requirements", "duration", "output", "description"]
              }
            }
          },
          required: ["title", "objective", "actors", "steps"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("Model returned empty response");
    
    const parsedData = JSON.parse(text);
    // Ensure the type is correctly attached back to the result
    return { ...parsedData, type } as SOPData;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

export const validateApiKey = async (apiKey: string): Promise<boolean> => {
  try {
    const ai = new GoogleGenAI({ apiKey });
    // Minimal request to validate key
    await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: "Test",
    });
    return true;
  } catch (error) {
    console.error("API Key Validation Failed:", error);
    throw error;
  }
};
