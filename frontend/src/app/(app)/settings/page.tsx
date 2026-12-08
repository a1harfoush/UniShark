// /frontend/src/app/(app)/settings/page.tsx
"use client";
import SettingsForm from "@/components/forms/SettingsForm";
import TestimonialButton from "@/components/ui/TestimonialButton";

export default function SettingsPage() {
  return (
        <div className="min-h-screen grid-background relative">
            
            <div className="relative z-10 p-4 md:p-6">
                {/* Enhanced Header */}
                <div className="mb-4 md:mb-6 lg:mb-8">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-3 md:mb-4 gap-1 md:gap-2">
                        <h1 className="font-heading text-lg md:text-xl lg:text-2xl xl:text-3xl text-text-heading"
                            style={{ textShadow: '0 0 8px rgba(255, 255, 255, 0.3)' }}>
                            {"// SHARK CONFIGURATION PANEL"}
                        </h1>
                        <div className="font-body text-xs text-accent-primary">
                            [DEPLOYMENT_INTERFACE]
                        </div>
                    </div>
                    <div className="h-px bg-gradient-to-r from-transparent via-accent-primary to-transparent opacity-50"></div>
                </div>
                <SettingsForm />
                
                
                {/* Testimonial Section */}
                <div className="mt-8 pt-6 border-t border-accent-primary/20">
                    <div className="text-center">
                        <h2 className="font-heading text-lg text-accent-primary mb-3 animate-flicker"
                            style={{ textShadow: '0 0 5px rgba(137, 221, 255, 0.6)' }}>
                            {"// SHARE YOUR HUNT EXPERIENCE"}
                        </h2>
                        <p className="font-mono text-sm text-text-secondary mb-4 max-w-md mx-auto">
                            Help other digital predators by sharing your experience with the shark hunting system
                        </p>
                        <TestimonialButton 
                            className="inline-block border border-accent-primary bg-accent-primary/20 px-6 py-3 font-body text-accent-primary hover:bg-accent-primary/30"
                        />
                    </div>
                </div>
            </div>
            
        </div>
  );
}
