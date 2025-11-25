import { GoogleGenAI, Type } from "@google/genai";
import { InvestorProfile } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  console.error("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });
const model = 'gemini-2.5-flash';

export interface KeyIndex {
    name: string;
    value: string;
    change: string;
}

export interface KeyEvent {
    event: string;
    impact: string;
}

export interface PublicationData {
    keyIndices: KeyIndex[];
    bigPicture: string;
    aiSummary: string;
    cryptoCorner: string;
    keyEvents: KeyEvent[];
    personalizedTakeaways: {
        [key in InvestorProfile]: string;
    };
}

export interface TrendAnalysis {
    text: string;
    sources: { uri: string; title: string }[];
}


export const generatePublicationReadyContent = async (timeframe: 'daily' | 'weekly'): Promise<PublicationData> => {
    const systemPrompt = "You are a financial data provider API. Your role is to generate a complete, plausible, but fictional, market infographic content set in a consistent JSON format. Do not use real-time data. Create a realistic-sounding market narrative suitable for publication.";
    const userQuery = `Generate a complete ${timeframe} market summary for the next period. The summary should include:
1. "keyIndices": An array of 3 objects for 'S&P 500', 'Dow Jones', and 'Nasdaq'. Each object needs a 'name', a plausible 'value' (e.g., "5,432.10"), and a 'change' (e.g., "+1.25%" or "-0.50%").
2. "bigPicture": A summary (40-60 words) of the period's market performance.
3. "aiSummary": A synthesized, single-paragraph summary of the big picture and crypto corner.
4. "cryptoCorner": A summary (30-50 words) on Bitcoin and the crypto market.
5. "keyEvents": An array of 2-3 objects, each with an 'event' title and a 2-3 sentence 'impact' explanation.
6. "personalizedTakeaways": An object with keys for "${InvestorProfile.LongTerm}", "${InvestorProfile.ShortTerm}", and "${InvestorProfile.New}". Each value should be a string containing 3-4 bullet points of advice for that profile, formatted with markdown (*).
Provide the output as a single JSON object.`;

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: [{ parts: [{ text: userQuery }] }],
            config: {
                systemInstruction: systemPrompt,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        keyIndices: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    name: { type: Type.STRING },
                                    value: { type: Type.STRING },
                                    change: { type: Type.STRING },
                                },
                                required: ["name", "value", "change"]
                            }
                        },
                        bigPicture: { type: Type.STRING },
                        aiSummary: { type: Type.STRING },
                        cryptoCorner: { type: Type.STRING },
                        keyEvents: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    event: { type: Type.STRING },
                                    impact: { type: Type.STRING },
                                },
                                required: ["event", "impact"]
                            }
                        },
                        personalizedTakeaways: {
                            type: Type.OBJECT,
                            properties: {
                                [InvestorProfile.LongTerm]: { type: Type.STRING },
                                [InvestorProfile.ShortTerm]: { type: Type.STRING },
                                [InvestorProfile.New]: { type: Type.STRING },
                            },
                             required: [InvestorProfile.LongTerm, InvestorProfile.ShortTerm, InvestorProfile.New]
                        }
                    },
                    required: ["keyIndices", "bigPicture", "aiSummary", "cryptoCorner", "keyEvents", "personalizedTakeaways"]
                }
            },
        });
        const jsonText = response.text;
        return JSON.parse(jsonText);
    } catch (error) {
        console.error('Error calling Gemini API for market data refresh:', error);
        return {
            keyIndices: [
                { name: 'S&P 500', value: 'N/A', change: 'N/A' },
                { name: 'Dow Jones', value: 'N/A', change: 'N/A' },
                { name: 'Nasdaq', value: 'N/A', change: 'N/A' },
            ],
            bigPicture: "Error fetching new market data. The AI service may be temporarily unavailable.",
            aiSummary: "Could not generate AI summary due to a service error.",
            cryptoCorner: "Crypto data could not be refreshed due to an AI service error.",
            keyEvents: [{ event: "AI Service Error", impact: "Could not fetch key events." }],
            personalizedTakeaways: {
                [InvestorProfile.LongTerm]: "Could not generate takeaways.",
                [InvestorProfile.ShortTerm]: "Could not generate takeaways.",
                [InvestorProfile.New]: "Could not generate takeaways.",
            }
        };
    }
};

export const getTrendAnalysis = async (topic: string): Promise<TrendAnalysis> => {
    const searchAi = new GoogleGenAI({ apiKey: process.env.API_KEY! });
    const prompt = `Analyze the latest market trends and news specifically regarding: "${topic}". 
    Provide a concise, high-impact summary of what is happening right now, the key drivers, and a brief outlook. 
    Focus on recent developments (last 24-48 hours if possible).`;

    try {
        const response = await searchAi.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                tools: [{ googleSearch: {} }],
            },
        });

        const text = response.text || "No analysis generated.";
        
        // Extract grounding chunks for sources
        const sources: { uri: string; title: string }[] = [];
        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        
        chunks.forEach((chunk: any) => {
            if (chunk.web) {
                sources.push({
                    uri: chunk.web.uri,
                    title: chunk.web.title
                });
            }
        });

        // Deduplicate sources
        const uniqueSources = Array.from(new Map(sources.map(item => [item.uri, item])).values());

        return { text, sources: uniqueSources };
    } catch (error) {
        console.error("Trend analysis error:", error);
        return { 
            text: "Unable to analyze trends at this moment. Please try again later.", 
            sources: [] 
        };
    }
};