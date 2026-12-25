import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
function MainLayout({ children }) {
  return <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1E293B]">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>;
}
export {
  MainLayout as default
};
