import React, { useState } from 'react';
import { getTrendAnalysis, TrendAnalysis } from '../services/geminiService';
import { PulseIcon, SparklesIcon } from './icons/IntelligenceIcons';

const TrendHunter: React.FC = () => {
    const [topic, setTopic] = useState('');
    const [analysis, setAnalysis] = useState<TrendAnalysis | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSearch = async () => {
        if (!topic.trim()) return;
        setIsLoading(true);
        setAnalysis(null);
        const result = await getTrendAnalysis(topic);
        setAnalysis(result);
        setIsLoading(false);
    };

    return (
        <div className="bg-white rounded-xl shadow-lg p-6 border border-[#EAE2B7] flex flex-col h-full">
            <div className="flex items-center gap-3 mb-4">
                <div className="bg-[#F77F00] p-2 rounded-lg text-white">
                    <PulseIcon className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-bold text-[#003049]">Trend Pulse</h2>
            </div>
            <p className="text-gray-600 mb-4 text-sm">
                Use Gemini Search Grounding to find real-time market trends, news, and emerging opportunities.
            </p>

            <div className="flex gap-2 mb-6">
                <input 
                    type="text" 
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., EV Stocks, AI Regulations, Gold Price"
                    className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#F77F00] text-[#003049]"
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                />
                <button 
                    onClick={handleSearch}
                    disabled={isLoading || !topic.trim()}
                    className="bg-[#003049] text-white px-4 py-2 rounded-lg font-medium hover:bg-[#004e75] transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                    {isLoading ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                        <>
                            <SparklesIcon className="w-5 h-5" />
                            <span>Scan</span>
                        </>
                    )}
                </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar min-h-[200px] bg-[#FDFDFD] rounded-lg border border-gray-100 p-4">
                {analysis ? (
                    <div>
                        <div className="prose prose-sm max-w-none text-gray-800 mb-6 whitespace-pre-wrap leading-relaxed">
                            {analysis.text}
                        </div>
                        {analysis.sources.length > 0 && (
                            <div className="mt-4 pt-4 border-t border-gray-200">
                                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Sources</h4>
                                <ul className="space-y-2">
                                    {analysis.sources.map((source, idx) => (
                                        <li key={idx}>
                                            <a 
                                                href={source.uri} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="text-[#2a9d8f] hover:text-[#21867a] text-xs hover:underline truncate block"
                                            >
                                                {source.title || source.uri}
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                ) : (
                    !isLoading && (
                        <div className="h-full flex flex-col items-center justify-center text-gray-400 text-center p-4">
                            <SparklesIcon className="w-10 h-10 mb-2 opacity-20" />
                            <p className="text-sm">Enter a topic above to get a real-time grounded analysis.</p>
                        </div>
                    )
                )}
            </div>
        </div>
    );
};

export default TrendHunter;