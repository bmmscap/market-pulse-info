import React, { useEffect, useRef } from 'react';
import { Chart } from 'chart.js/auto';
import * as AnnotationPluginModule from 'chartjs-plugin-annotation';

// Register necessary components and plugins
Chart.register(AnnotationPluginModule.default);

const chartColors = {
    darkBlue: '#003049',
    red: '#d62828',
    orange: '#f77f00',
    yellow: '#fcbf49',
    platinum: '#eae2b7',
    gray: '#778DA9',
    green: '#2a9d8f'
};

const defaultTooltipOptions = {
    plugins: {
        tooltip: {
            callbacks: {
                title: function(tooltipItems: any) {
                    const item = tooltipItems[0];
                    let label = item.chart.data.labels[item.dataIndex];
                    return Array.isArray(label) ? label.join(' ') : label;
                }
            }
        }
    }
};

const chartContainerClass = "relative w-full max-w-[600px] mx-auto h-[320px] max-h-[400px] sm:h-[350px]";

export const SentimentChart: React.FC = () => {
    const chartRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!chartRef.current) return;
        const chart = new Chart(chartRef.current, {
            type: 'doughnut',
            data: {
                labels: ['Cautious', 'Neutral', 'Bullish'],
                datasets: [{
                    label: 'Market Sentiment',
                    data: [45, 40, 15],
                    backgroundColor: [chartColors.gray, chartColors.yellow, chartColors.green],
                    borderColor: '#ffffff',
                    borderWidth: 4,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    ...defaultTooltipOptions.plugins,
                    legend: { position: 'bottom', labels: { font: { size: 14, family: 'Inter' } } },
                    title: { display: true, text: 'Current Market Sentiment', font: { size: 18, weight: '600', family: 'Inter' }, color: chartColors.darkBlue }
                }
            }
        });
        return () => chart.destroy();
    }, []);

    return <div className={chartContainerClass}><canvas ref={chartRef}></canvas></div>;
};

interface SectorRotationChartProps {
    timeframe: 'daily' | 'weekly';
}

export const SectorRotationChart: React.FC<SectorRotationChartProps> = ({ timeframe }) => {
    const chartRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!chartRef.current) return;

        const isDaily = timeframe === 'daily';

        const chartData = {
            labels: isDaily ? ["Today's Performance"] : ['Financials (XLF)', 'Tech (XLK)', 'S&P 500 (SPY)', 'Healthcare (XLV)'],
            datasets: isDaily 
            ? [
                {
                    label: 'S&P 500 (SPY)', data: [0.2],
                    backgroundColor: chartColors.gray, borderColor: chartColors.gray, borderWidth: 1
                }, 
                {
                    label: 'Financials (XLF)', data: [1.8],
                    backgroundColor: chartColors.darkBlue, borderColor: chartColors.darkBlue, borderWidth: 1
                }
            ] 
            : [
                {
                    label: 'Week-to-Date Performance',
                    data: [2.5, 1.2, 0.8, -0.5],
                    backgroundColor: [chartColors.darkBlue, chartColors.gray, chartColors.green, chartColors.red],
                    borderColor: '#ffffff',
                    borderWidth: 1,
                }
            ]
        };

        const chartOptions: any = {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: isDaily ? 'x' : 'y',
            scales: isDaily 
                ? { y: { beginAtZero: true, ticks: { callback: (value: any) => value + '%' } } } 
                : { x: { beginAtZero: true, ticks: { callback: (value: any) => value + '%' } } },
            plugins: {
                ...defaultTooltipOptions.plugins,
                legend: { position: 'bottom', display: isDaily }, // Only show legend for daily view
                title: { 
                    display: true, 
                    text: isDaily ? "Financials vs. S&P 500 (Today)" : "Sector Performance (Week-to-Date)",
                    font: { size: 18, weight: '600', family: 'Inter' }, 
                    color: chartColors.darkBlue 
                }
            }
        };

        const chart = new Chart(chartRef.current, {
            type: 'bar',
            data: chartData,
            options: chartOptions,
        });

        return () => chart.destroy();
    }, [timeframe]);
    
    return <div className={chartContainerClass}><canvas ref={chartRef}></canvas></div>;
};

export const BitcoinChart: React.FC = () => {
    const chartRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!chartRef.current) return;
        const labels = Array.from({ length: 30 }, (_, i) => `Day ${i + 1}`);
        const priceData = [122500, 124000, 123500, 125500, 126000, 125800, 124500, 125000, 123000, 122500, 124000, 123800, 122000, 121500, 120000, 121000, 119500, 118000, 119000, 120500, 121000, 119800, 115000, 112000, 108000, 104782, 109500, 111300, 110500, 113083];

        const chart = new Chart(chartRef.current, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{ label: 'Bitcoin Price (USD)', data: priceData, fill: false, borderColor: chartColors.orange, tension: 0.1, pointRadius: 0 }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { ticks: { callback: (value: any) => '$' + (value / 1000) + 'k' } },
                    x: { display: false }
                },
                plugins: {
                    ...defaultTooltipOptions.plugins,
                    legend: { display: false },
                    title: { display: true, text: 'Bitcoin Price (Last 30 Days)', font: { size: 18, weight: '600', family: 'Inter' }, color: chartColors.darkBlue },
                    annotation: {
                        annotations: {
                            line1: { type: 'line', yMin: 100000, yMax: 100000, borderColor: chartColors.red, borderWidth: 2, borderDash: [6, 6], label: { content: '$100k Support', enabled: true, position: 'start', backgroundColor: 'rgba(214, 40, 40, 0.8)' } }
                        }
                    }
                }
            }
        });

        return () => chart.destroy();
    }, []);
    
    return <div className={chartContainerClass}><canvas ref={chartRef}></canvas></div>;
};