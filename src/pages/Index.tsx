// import Header from '../components/Header';
import HeroSection from '../components/HeroSection';
import LearningPaths from '../components/LearningPaths';
import FeaturesSection from '../components/FeaturesSection';
import StatsSection from '../components/StatsSection';
import Footer from '../components/Footer';

const Index = () => {
  return (
    <div className="bg-cyber-charcoal text-foreground section-transition pt-16 sm:pt-20">
      {/* <Header /> Removed to prevent duplicate nav bar */}
      <HeroSection />

      {/* Enhanced smooth transition overlay */}
      <div className="hero-to-section-transition h-40 -mt-40 relative z-10"></div>

      <div className="section-fade-in relative z-20">
        <LearningPaths />
      </div>

      {/* Additional transition between sections */}
      <div className="h-16 bg-gradient-to-b from-transparent to-background/20 relative z-15"></div>

      <div className="section-transition relative z-20">
        <FeaturesSection />
      </div>

      {/* Additional transition between sections */}
      <div className="h-16 bg-gradient-to-b from-transparent to-background/20 relative z-15"></div>

      <div className="section-transition relative z-20">
        <StatsSection />
      </div>

      <div className="section-fade-out relative z-20">
        <Footer />
      </div>
    </div>
  );
};

export default Index;
