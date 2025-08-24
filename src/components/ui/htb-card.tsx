import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface HTBCardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
  variant?: 'default' | 'premium' | 'featured';
}

interface HTBCardHeaderProps {
  children: React.ReactNode;
  className?: string;
}

interface HTBCardContentProps {
  children: React.ReactNode;
  className?: string;
}

interface HTBCardFooterProps {
  children: React.ReactNode;
  className?: string;
}

interface HTBCardTitleProps {
  children: React.ReactNode;
  className?: string;
}

interface HTBCardDescriptionProps {
  children: React.ReactNode;
  className?: string;
}

interface HTBCardButtonProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'outline';
  disabled?: boolean;
}

// Main Card Component
const HTBCard = React.forwardRef<HTMLDivElement, HTBCardProps>(
  ({ children, className, hover = true, onClick, variant = 'default', ...props }, ref) => {
    const baseClasses = cn(
      // Base styling
      "relative rounded-xl overflow-hidden transition-all duration-300 cursor-pointer group",
      // Semi-transparent background with layered effect
      "bg-[#2A2E33]/80 backdrop-blur-sm",
      // Subtle border with brand green
      "border border-cyber-green/30",
      // Box shadow for depth
      "shadow-lg shadow-black/20",
      // Hover effects
      hover && [
        "hover:bg-[#2A2E33]/90",
        "hover:border-cyber-green/50",
        "hover:shadow-xl hover:shadow-cyber-green/10",
        "hover:scale-[1.02]"
      ],
      // Variant styles
      variant === 'premium' && "border-[#FFD700]/40 bg-gradient-to-br from-[#2A2E33]/80 to-[#3A3E43]/80",
      variant === 'featured' && "border-cyber-green/60 bg-gradient-to-br from-[#2A2E33]/90 to-[#1A1A1A]/90",
      className
    );

    return (
      <motion.div
        ref={ref}
        className={baseClasses}
        onClick={onClick}
        whileHover={hover ? { y: -4 } : undefined}
        transition={{ duration: 0.2, ease: "easeOut" }}
        {...props}
      >
        {/* Subtle glow effect on hover */}
        <div className="absolute inset-0 bg-gradient-to-br from-cyber-green/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        {children}
      </motion.div>
    );
  }
);

// Card Header
const HTBCardHeader = React.forwardRef<HTMLDivElement, HTBCardHeaderProps>(
  ({ children, className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("relative z-10 p-6 pb-4", className)}
      {...props}
    >
      {children}
    </div>
  )
);

// Card Content
const HTBCardContent = React.forwardRef<HTMLDivElement, HTBCardContentProps>(
  ({ children, className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("relative z-10 px-6 pb-4", className)}
      {...props}
    >
      {children}
    </div>
  )
);

// Card Footer
const HTBCardFooter = React.forwardRef<HTMLDivElement, HTBCardFooterProps>(
  ({ children, className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("relative z-10 p-6 pt-4 border-t border-cyber-green/20", className)}
      {...props}
    >
      {children}
    </div>
  )
);

// Card Title
const HTBCardTitle = React.forwardRef<HTMLHeadingElement, HTBCardTitleProps>(
  ({ children, className, ...props }, ref) => (
    <h3
      ref={ref}
      className={cn(
        "text-xl font-bold text-cyber-green mb-2 font-identity-secondary group-hover:text-cyber-green/80 transition-colors duration-300",
        className
      )}
      {...props}
    >
      {children}
    </h3>
  )
);

// Card Description
const HTBCardDescription = React.forwardRef<HTMLParagraphElement, HTBCardDescriptionProps>(
  ({ children, className, ...props }, ref) => (
    <p
      ref={ref}
      className={cn("text-sm text-gray-300 leading-relaxed", className)}
      {...props}
    >
      {children}
    </p>
  )
);

// Card Button
const HTBCardButton = React.forwardRef<HTMLButtonElement, HTBCardButtonProps>(
  ({ children, className, onClick, variant = 'primary', disabled = false, ...props }, ref) => {
    const buttonClasses = cn(
      "w-full py-3 px-4 rounded-lg font-mono text-sm font-medium transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#2A2E33]",
      // Primary variant
      variant === 'primary' && [
        "bg-cyber-green text-black border border-cyber-green",
        "hover:bg-cyber-green/80 hover:border-cyber-green/80",
        "focus:ring-cyber-green/50"
      ],
      // Secondary variant
      variant === 'secondary' && [
        "bg-transparent text-cyber-green border border-cyber-green",
        "hover:bg-cyber-green/10 hover:border-cyber-green/80",
        "focus:ring-cyber-green/50"
      ],
      // Outline variant
      variant === 'outline' && [
        "bg-transparent text-gray-300 border border-gray-600",
        "hover:bg-gray-700 hover:border-gray-500 hover:text-white",
        "focus:ring-gray-500/50"
      ],
      // Disabled state
      disabled && "opacity-50 cursor-not-allowed hover:bg-current hover:border-current",
      className
    );

    return (
      <button
        ref={ref}
        className={buttonClasses}
        onClick={onClick}
        disabled={disabled}
        {...props}
      >
        {children}
      </button>
    );
  }
);

HTBCard.displayName = "HTBCard";
HTBCardHeader.displayName = "HTBCardHeader";
HTBCardContent.displayName = "HTBCardContent";
HTBCardFooter.displayName = "HTBCardFooter";
HTBCardTitle.displayName = "HTBCardTitle";
HTBCardDescription.displayName = "HTBCardDescription";
HTBCardButton.displayName = "HTBCardButton";

export {
  HTBCard,
  HTBCardHeader,
  HTBCardContent,
  HTBCardFooter,
  HTBCardTitle,
  HTBCardDescription,
  HTBCardButton,
};
