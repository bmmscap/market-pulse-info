import React, { useState, useCallback, useEffect } from 'react';
import { InvestorProfile, Timeframe } from './types';
import * as geminiService from './services/geminiService';
import { SentimentChart, SectorRotationChart, BitcoinChart } from './components/charts/index';
import LiveBriefing from './components/LiveBriefing';
import TrendHunter from './components/TrendHunter';
import LiveBrainstorm from './components/LiveBrainstorm';
import { BrainIcon, PulseIcon } from './components/icons/IntelligenceIcons';
import Modal from './components/Modal';

const initialPublicationData: geminiService.PublicationData = {
    keyIndices: [
        { name: 'S&P 500', value: '5,487.03', change: '+1.19%' },
        { name: 'Dow Jones', value: '39,150.33', change: '+0.04%' },
        { name: 'Nasdaq', value: '17,857.02', change: '+1.96%' },
    ],
    bigPicture: "The market experienced a rollercoaster week, initially struggling with renewed inflation fears and mixed corporate earnings. However, a late-week rally, particularly in the tech sector, helped major indices recover some losses. Geopolitical tensions continue to be a background concern for investors.",
    aiSummary: "Synthesizing the week's events, the market demonstrated resilience by overcoming early inflationary jitters with a strong tech-led rebound. While Bitcoin showed volatility, its ability to hold key support levels suggests continued institutional interest. Investors should monitor both macroeconomic indicators and sector-specific performance for future direction.",
    cryptoCorner: "Bitcoin had a volatile week, dropping early on concerns over regulatory pressure before staging a solid rebound. The cryptocurrency successfully defended the $60,000 support, signaling underlying strength, but faces significant overhead resistance around $70,000 as institutional interest remains strong.",
    keyEvents: [
        { event: "Renewed Inflation Fears", impact: "Higher-than-expected inflation data early in the week spooked investors, leading to a sell-off in bonds and rate-sensitive stocks. This highlights the market's sensitivity to Federal Reserve policy and its potential impact on corporate borrowing costs and consumer spending." },
        { event: "Tech Sector Rally", impact: "Major technology stocks rebounded late in the week, driven by strong earnings reports and optimism around AI adoption. This rally helped offset losses in other sectors." }
    ],
    personalizedTakeaways: {
        [InvestorProfile.LongTerm]: "Focus on fundamentals and ignore short-term volatility.",
        [InvestorProfile.ShortTerm]: "Watch for key technical levels in the S&P 500.",
        [InvestorProfile.New]: "Consider dollar-cost averaging during dips."
    }
};

function App() {
    const [timeframe, setTimeframe] = useState<Timeframe>(Timeframe.Weekly);
    const [investorProfile, setInvestorProfile] = useState<InvestorProfile>(InvestorProfile.LongTerm);
    const [data, setData] = useState<geminiService.PublicationData>(initialPublicationData);
    const [isLoading, setIsLoading] = useState(false);
    const [showLiveBriefing, setShowLiveBriefing] = useState(false);
    const [activeTab, setActiveTab] = useState<'market' | 'intelligence'>('market');

    const refreshData = useCallback(async () => {
        setIsLoading(true);
        const newData = await geminiService.generatePublicationReadyContent(timeframe);
        setData(newData);
        setIsLoading(false);
    }, [timeframe]);

    // Initial load (simulated to avoid immediate API cost, using initial data)
    useEffect(() => {
        // In a real app, you might fetch here. We'll stick to initialData for now.
    }, []);

    return (
        <div className="min-h-screen bg-[#EAE2B7] text-[#003049] font-sans pb-12">
            {/* Header */}
            <header className="bg-[#003049] text-white p-6 shadow-md">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="flex items-center gap-3">
                        <div className="bg-[#F77F00] p-2 rounded-lg">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-white">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 0 0 6 14.25h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 14.25h-2.25m-9 0h9m-9 0a9 9 0 0 0-9 9l3 3m0 0 6-6m0 0 6 6m0 0 3-3" />
                            </svg>
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight text-[#EAE2B7]">Market Pulse</h1>
                            <p className="text-sm text-gray-300 uppercase tracking-widest">AI-Powered Infographic</p>
                        </div>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="flex bg-[#00263a] rounded-lg p-1">
                        <button
                            onClick={() => setActiveTab('market')}
                            className={`px-6 py-2 rounded-md text-sm font-semibold transition-all ${
                                activeTab === 'market' ? 'bg-[#FCBF49] text-[#003049]' : 'text-gray-300 hover:text-white'
                            }`}
                        >
                            Dashboard
                        </button>
                        <button
                            onClick={() => setActiveTab('intelligence')}
                            className={`px-6 py-2 rounded-md text-sm font-semibold transition-all flex items-center gap-2 ${
                                activeTab === 'intelligence' ? 'bg-[#FCBF49] text-[#003049]' : 'text-gray-300 hover:text-white'
                            }`}
                        >
                            <BrainIcon className="w-4 h-4" />
                            Intelligence
                        </button>
                    </div>

                    <div className="flex items-center gap-3">
                        <button 
                            onClick={() => setShowLiveBriefing(true)}
                            className="bg-[#D62828] hover:bg-[#F77F00] text-white px-4 py-2 rounded-full font-semibold transition shadow-lg flex items-center gap-2"
                        >
                             <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                                <path d="M8.25 4.5a3.75 3.75 0 1 1 7.5 0v8.25a3.75 3.75 0 1 1-7.5 0V4.5Z" />
                                <path d="M6 10.5a.75.75 0 0 1 .75.75v1.5a5.25 5.25 0 1 0 10.5 0v-1.5a.75.75 0 0 1 1.5 0v1.5a6.751 6.751 0 0 1-6 6.709v2.291h3a.75.75 0 0 1 0 1.5h-7.5a.75.75 0 0 1 0-1.5h3v-2.291a6.751 6.751 0 0 1-6-6.709v-1.5A.75.75 0 0 1 6 10.5Z" />
                            </svg>
                            Live Briefing
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto p-6">
                
                {activeTab === 'market' ? (
                    <div className="animate-fadeIn">
                        {/* Controls */}
                        <div className="flex flex-wrap justify-between items-center mb-8 gap-4 bg-white p-4 rounded-xl shadow-sm border border-[#D62828] border-opacity-10">
                            <div className="flex gap-4 items-center">
                                <span className="font-semibold text-[#003049]">Timeframe:</span>
                                <div className="flex bg-gray-100 rounded-lg p-1">
                                    {Object.values(Timeframe).map((tf) => (
                                        <button
                                            key={tf}
                                            onClick={() => setTimeframe(tf)}
                                            className={`px-4 py-1 rounded-md text-sm font-medium transition ${timeframe === tf ? 'bg-[#003049] text-white shadow-md' : 'text-gray-600 hover:bg-gray-200'}`}
                                        >
                                            {tf.charAt(0).toUpperCase() + tf.slice(1)}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            
                            <div className="flex gap-4 items-center">
                                <span className="font-semibold text-[#003049]">Investor Profile:</span>
                                <select 
                                    value={investorProfile} 
                                    onChange={(e) => setInvestorProfile(e.target.value as InvestorProfile)}
                                    className="bg-gray-100 border-none rounded-lg px-4 py-2 text-sm font-medium text-[#003049] focus:ring-2 focus:ring-[#F77F00]"
                                >
                                    {Object.values(InvestorProfile).map((profile) => (
                                        <option key={profile} value={profile}>{profile}</option>
                                    ))}
                                </select>
                            </div>

                             <button 
                                onClick={refreshData}
                                disabled={isLoading}
                                className="bg-[#003049] text-white px-6 py-2 rounded-lg font-medium hover:bg-[#004e75] transition-colors disabled:opacity-50 flex items-center gap-2 ml-auto"
                            >
                                {isLoading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Generate New Report'}
                            </button>
                        </div>

                        {/* Main Grid */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            
                            {/* Key Indices - Top Row */}
                            <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-4">
                                {data.keyIndices.map((index, i) => (
                                    <div key={i} className="bg-white p-6 rounded-xl shadow-md border-l-8 border-[#F77F00] flex justify-between items-center">
                                        <div>
                                            <h3 className="text-gray-500 text-sm font-bold uppercase">{index.name}</h3>
                                            <p className="text-2xl font-black text-[#003049]">{index.value}</p>
                                        </div>
                                        <span className={`text-lg font-bold ${index.change.startsWith('+') ? 'text-[#2a9d8f]' : 'text-[#d62828]'}`}>
                                            {index.change}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            {/* Big Picture & Sentiment */}
                            <div className="lg:col-span-8 bg-white p-6 rounded-xl shadow-lg border border-gray-100">
                                <h2 className="text-2xl font-bold mb-4 text-[#003049] border-b-2 border-[#FCBF49] inline-block pb-1">The Big Picture</h2>
                                <p className="text-lg text-gray-700 leading-relaxed mb-6 font-medium">
                                    {data.bigPicture}
                                </p>
                                <div className="bg-[#003049] text-white p-4 rounded-lg relative overflow-hidden">
                                    <div className="relative z-10">
                                        <h3 className="font-bold text-[#FCBF49] mb-2 flex items-center gap-2">
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
                                            </svg>
                                            AI Synthesis
                                        </h3>
                                        <p className="text-sm text-gray-200 italic">"{data.aiSummary}"</p>
                                    </div>
                                </div>
                            </div>

                            <div className="lg:col-span-4 flex flex-col gap-6">
                                <div className="bg-white p-4 rounded-xl shadow-md h-full">
                                    <SentimentChart />
                                </div>
                            </div>

                            {/* Sector Rotation & Crypto */}
                            <div className="lg:col-span-7 bg-white p-6 rounded-xl shadow-md">
                                <SectorRotationChart timeframe={timeframe} />
                            </div>

                            <div className="lg:col-span-5 bg-white p-6 rounded-xl shadow-md border-t-4 border-[#F77F00]">
                                <h3 className="text-xl font-bold text-[#003049] mb-2">Crypto Corner</h3>
                                <p className="text-gray-600 text-sm mb-4">{data.cryptoCorner}</p>
                                <div className="h-48">
                                    <BitcoinChart />
                                </div>
                            </div>

                            {/* Key Events */}
                            <div className="lg:col-span-6 bg-white p-6 rounded-xl shadow-md">
                                <h3 className="text-xl font-bold text-[#003049] mb-4 flex items-center gap-2">
                                    <span className="bg-[#D62828] w-2 h-6 block rounded-sm"></span>
                                    Market Movers
                                </h3>
                                <div className="space-y-4">
                                    {data.keyEvents.map((evt, idx) => (
                                        <div key={idx} className="pb-4 border-b border-gray-100 last:border-0">
                                            <h4 className="font-bold text-[#D62828] text-lg">{evt.event}</h4>
                                            <p className="text-gray-700 text-sm mt-1">{evt.impact}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Personalized Takeaways */}
                            <div className="lg:col-span-6 bg-[#003049] p-6 rounded-xl shadow-lg text-white relative overflow-hidden">
                                <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-[#FCBF49] rounded-full opacity-20"></div>
                                <h3 className="text-xl font-bold text-[#FCBF49] mb-1">Your Playbook</h3>
                                <p className="text-xs text-gray-300 mb-4 uppercase tracking-wider">{investorProfile}</p>
                                
                                <div className="space-y-2">
                                    {data.personalizedTakeaways[investorProfile].split('*').filter(t => t.trim()).map((tip, idx) => (
                                        <div key={idx} className="flex items-start gap-3">
                                            <span className="text-[#F77F00] mt-1">➜</span>
                                            <p className="text-sm text-gray-200">{tip.trim()}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    /* Intelligence Tab Content */
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[600px] animate-fadeIn">
                        <TrendHunter />
                        <LiveBrainstorm />
                    </div>
                )}

            </main>

            {/* Live Briefing Modal */}
            {showLiveBriefing && (
                <LiveBriefing 
                    marketContext={data.aiSummary + "\n\n" + data.bigPicture} 
                    onClose={() => setShowLiveBriefing(false)} 
                />
            )}
            
             {/* Loading Overlay */}
             <Modal isOpen={isLoading} onClose={() => {}} title="Generating Report..." isLoading={true}>
                <p className="text-center text-gray-500">Our AI analysts are compiling the latest market data for you.</p>
            </Modal>
        </div>
    );
}

export default App;