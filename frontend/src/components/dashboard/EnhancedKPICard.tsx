"use client";

import { Card } from "@/components/ui/Card";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";

interface EnhancedKPICardProps {
  title: string;
  value: number;
  subtitle?: string;
  href?: string;
  isScanning?: boolean;
  priority?: "high" | "medium" | "low";
  trend?: {
    value: number;
    label: string;
  };
  icon?: string;
}

export default function EnhancedKPICard({ 
  title, 
  value, 
  subtitle, 
  href, 
  isScanning, 
  priority = "medium",
  trend,
  icon = "📊"
}: EnhancedKPICardProps) {
  const [displayValue, setDisplayValue] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const prevValueRef = useRef(value);

  const priorityColors = {
    high: "text-state-error",
    medium: "text-state-warning", 
    low: "text-text-primary"
  };

  const priorityGlow = {
    high: "rgba(244, 67, 54, 0.4)",
    medium: "rgba(255, 145, 0, 0.4)",
    low: "rgba(195, 232, 141, 0.4)"
  };

  const trendColors = {
    positive: "text-state-success",
    negative: "text-state-error",
    neutral: "text-text-secondary"
  };

  // Animate number changes with digit pop-in effect
  useEffect(() => {
    if (prevValueRef.current !== value) {
      setIsAnimating(true);
      
      // Animate from previous to new value
      const duration = 500;
      const steps = 20;
      const increment = (value - prevValueRef.current) / steps;
      let currentStep = 0;

      const timer = setInterval(() => {
        currentStep++;
        if (currentStep >= steps) {
          setDisplayValue(value);
          clearInterval(timer);
          setTimeout(() => setIsAnimating(false), 100);
        } else {
          setDisplayValue(Math.round(prevValueRef.current + increment * currentStep));
        }
      }, duration / steps);

      prevValueRef.current = value;
      return () => clearInterval(timer);
    } else {
      setDisplayValue(value);
    }
  }, [value]);

  const getTrendType = () => {
    if (!trend) return "neutral";
    if (trend.value > 0) return "positive";
    if (trend.value < 0) return "negative";
    return "neutral";
  };

  const content = (
    <Card className={`hud-card relative overflow-hidden h-full transition-all duration-300 hover:border-accent-primary/50 ${isScanning ? 'animate-pulse' : ''}`}>
      {/* Corner brackets with enhanced animation */}
      <div className="absolute top-1 left-1 w-3 h-3 border-l-2 border-t-2 border-accent-primary opacity-30 transition-all duration-300"></div>
      <div className="absolute top-1 right-1 w-3 h-3 border-r-2 border-t-2 border-accent-primary opacity-30 transition-all duration-300"></div>
      <div className="absolute bottom-1 left-1 w-3 h-3 border-l-2 border-b-2 border-accent-primary opacity-30 transition-all duration-300"></div>
      <div className="absolute bottom-1 right-1 w-3 h-3 border-r-2 border-b-2 border-accent-primary opacity-30 transition-all duration-300"></div>
      
      <div className="p-4 h-full flex flex-col justify-between">
        <div>
          {/* Icon and Title Row */}
          <div className="flex items-center gap-2 mb-3">
            <span className="text-2xl" role="img" aria-label={title}>
              {icon}
            </span>
            <h3 className="font-body font-bold text-base text-text-primary">
              {"// "}{title}
            </h3>
          </div>
          
          {/* Value with digit animation */}
          <div className="flex items-baseline justify-between mb-2">
            <span 
              className={`t-digit-group ${isAnimating ? 'is-animating' : ''} font-mono text-4xl font-bold ${priorityColors[priority]}`}
              style={{ 
                textShadow: `0 0 8px ${priorityGlow[priority]}`,
                filter: displayValue > 0 ? `drop-shadow(0 0 5px ${priorityGlow[priority]})` : 'none'
              }}
            >
              {displayValue.toLocaleString().split('').map((char, i) => (
                <span key={i} className="t-digit" data-stagger={i % 3}>
                  {char}
                </span>
              ))}
            </span>
            
            {href && (
              <span className="text-xs text-accent-primary hover:text-text-heading transition-colors font-mono cursor-pointer">
                [VIEW]
              </span>
            )}
          </div>

          {/* Trend Indicator */}
          {trend && (
            <div className={`flex items-center gap-1 mb-2 ${trendColors[getTrendType()]}`}>
              <span className="text-sm font-mono">
                {trend.value > 0 ? '↑' : trend.value < 0 ? '↓' : '→'}
              </span>
              <span className="text-xs font-mono">
                {Math.abs(trend.value)} {trend.label}
              </span>
            </div>
          )}
        </div>
        
        {subtitle && (
          <p className="text-xs text-text-secondary font-mono mt-2 opacity-80">
            {subtitle}
          </p>
        )}
        
        {/* Priority indicator with glow pulse */}
        {displayValue > 0 && (
          <div className="absolute top-2 right-8">
            <div 
              className={`w-2 h-2 rounded-full ${priority === 'high' ? 'bg-state-error animate-glow' : priority === 'medium' ? 'bg-state-warning' : 'bg-state-success'} animate-pulse`}
              style={{ 
                boxShadow: `0 0 6px ${priorityGlow[priority]}`
              }}
            />
          </div>
        )}
      </div>
    </Card>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full">
        {content}
      </Link>
    );
  }

  return content;
}
