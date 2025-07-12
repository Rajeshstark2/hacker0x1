// import Header from '../components/Header';
import HeroSection from '../components/HeroSection';
import LearningPaths from '../components/LearningPaths';
import FeaturesSection from '../components/FeaturesSection';
import StatsSection from '../components/StatsSection';
import Footer from '../components/Footer';

const Index = () => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* <Header /> Removed to prevent duplicate nav bar */}
      <HeroSection />
      <LearningPaths />
      <FeaturesSection />
      <StatsSection />
      <Footer />
    </div>
  );
};

export default Index;
