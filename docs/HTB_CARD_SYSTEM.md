# HTB-Style Card System Implementation

## Overview

This document outlines the implementation of the new Hack The Box-inspired card system for the cybersecurity learning platform. The new card design features semi-transparent backgrounds, muted green accents, and a professional cybersecurity aesthetic.

## Card Component Structure

### HTBCard Components

```tsx
import {
  HTBCard,
  HTBCardHeader,
  HTBCardContent,
  HTBCardFooter,
  HTBCardTitle,
  HTBCardDescription,
  HTBCardButton,
} from '@/components/ui/htb-card';
```

### Basic Usage

```tsx
<HTBCard variant="default">
  <HTBCardHeader>
    <HTBCardTitle>Mission Title</HTBCardTitle>
    <HTBCardDescription>Brief description of the mission</HTBCardDescription>
  </HTBCardHeader>
  
  <HTBCardContent>
    <p>Detailed content goes here...</p>
  </HTBCardContent>
  
  <HTBCardFooter>
    <HTBCardButton variant="primary">Start Mission</HTBCardButton>
  </HTBCardFooter>
</HTBCard>
```

## Design Specifications

### Color Palette

- **Background**: `#2A2E33` with 80% opacity
- **Border**: `#4A7043` with 30% opacity (muted sage green)
- **Hover Border**: `#5B8A56` with 50% opacity
- **Text Primary**: `#4A7043` (sage green)
- **Text Secondary**: `#gray-400`
- **Button Primary**: `#4A7043` background

### Card Variants

1. **Default**: Standard semi-transparent card
2. **Premium**: Gold accent border for premium content
3. **Featured**: Enhanced styling for featured content

### Responsive Design

- **Mobile**: Single column, reduced padding
- **Tablet**: 2-column grid
- **Desktop**: 3-4 column grid

## Mobile Optimizations

### Key Features

1. **Responsive Grid**: Automatically adjusts from 1 to 4 columns
2. **Touch-Friendly**: Larger touch targets on mobile
3. **Reduced Motion**: Simplified animations for performance
4. **Optimized Typography**: Adjusted font sizes for readability

### Mobile-Specific Classes

```css
@media (max-width: 640px) {
  .htb-card {
    padding: 1rem;
    transition: all 0.2s ease;
  }
  
  .htb-card:hover {
    transform: translateY(-2px);
  }
}
```

## Implementation Examples

### Learning Path Cards

```tsx
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
  {paths.map((path, index) => (
    <HTBCard key={index} variant={index === 0 ? 'featured' : 'default'}>
      <HTBCardHeader>
        <path.icon className="h-10 w-10 sm:h-12 sm:w-12 text-[#4A7043]" />
        <HTBCardTitle>{path.title}</HTBCardTitle>
        <p className="text-[#5B8A56] font-mono text-xs sm:text-sm">{path.subtitle}</p>
      </HTBCardHeader>
      
      <HTBCardContent>
        <HTBCardDescription>{path.description}</HTBCardDescription>
        {/* Stats section */}
      </HTBCardContent>
      
      <HTBCardFooter>
        <HTBCardButton variant="primary">Start Mission</HTBCardButton>
      </HTBCardFooter>
    </HTBCard>
  ))}
</div>
```

### Game Challenge Cards

```tsx
<HTBCard variant="featured">
  <HTBCardHeader>
    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
      <div>
        <HTBCardTitle>🏆 Featured Challenge</HTBCardTitle>
        <p className="text-gray-400 font-mono">{game.title}</p>
      </div>
      <div className="text-left sm:text-right">
        <div className="text-xl sm:text-2xl font-bold text-yellow-500">{game.rewardXP} XP</div>
        <div className="text-sm text-gray-400">{game.rewardCubes} Cubes</div>
      </div>
    </div>
  </HTBCardHeader>
  
  <HTBCardContent>
    <HTBCardDescription>{game.description}</HTBCardDescription>
  </HTBCardContent>
  
  <HTBCardFooter>
    <HTBCardButton variant="primary">
      <Play className="h-4 w-4 mr-2" />
      Accept Challenge
    </HTBCardButton>
  </HTBCardFooter>
</HTBCard>
```

## CSS Classes

### Core HTB Card Classes

```css
.htb-card {
  background: rgba(42, 46, 51, 0.8);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(74, 112, 67, 0.3);
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.2);
  transition: all 0.3s ease;
}

.htb-card:hover {
  background: rgba(42, 46, 51, 0.9);
  border-color: rgba(91, 138, 86, 0.5);
  box-shadow: 0 8px 25px rgba(74, 112, 67, 0.1);
  transform: translateY(-4px);
}
```

### Variant Classes

```css
.htb-card-premium {
  background: linear-gradient(135deg, rgba(42, 46, 51, 0.8) 0%, rgba(58, 62, 67, 0.8) 100%);
  border-color: rgba(255, 215, 0, 0.4);
}

.htb-card-featured {
  background: linear-gradient(135deg, rgba(42, 46, 51, 0.9) 0%, rgba(26, 26, 26, 0.9) 100%);
  border-color: rgba(74, 112, 67, 0.6);
}
```

## Button Variants

### Primary Button
- Background: `#4A7043`
- Hover: `#5B8A56`
- Text: White

### Secondary Button
- Background: Transparent
- Border: `#4A7043`
- Text: `#4A7043`
- Hover: `#4A7043` background

### Outline Button
- Background: Transparent
- Border: Gray
- Text: Gray
- Hover: Gray background

## Migration Guide

### From Legacy Glass Cards

1. Replace `glass-card` class with `HTBCard` component
2. Update color references from neon green to muted sage green
3. Add mobile-responsive classes
4. Update button styling to match new design system

### Example Migration

**Before:**
```tsx
<div className="glass-card p-6 rounded-lg border border-primary">
  <h3 className="text-xl font-bold text-primary">{title}</h3>
  <p className="text-muted-foreground">{description}</p>
  <button className="bg-primary text-background">Action</button>
</div>
```

**After:**
```tsx
<HTBCard>
  <HTBCardHeader>
    <HTBCardTitle>{title}</HTBCardTitle>
  </HTBCardHeader>
  <HTBCardContent>
    <HTBCardDescription>{description}</HTBCardDescription>
  </HTBCardContent>
  <HTBCardFooter>
    <HTBCardButton variant="primary">Action</HTBCardButton>
  </HTBCardFooter>
</HTBCard>
```

## Best Practices

1. **Consistency**: Use HTB cards across all pages for uniform design
2. **Accessibility**: Ensure proper contrast ratios and keyboard navigation
3. **Performance**: Use CSS transforms for animations instead of layout changes
4. **Mobile-First**: Design for mobile and enhance for desktop
5. **Content Hierarchy**: Use proper heading structure within cards
