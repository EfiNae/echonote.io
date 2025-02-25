
import { motion } from "framer-motion";

interface ProgressBarProps {
  step: number;
}

const ProgressBar = ({ step }: ProgressBarProps) => {
  return (
    <div className="relative">
      <div className="absolute top-0 left-0 w-full h-1 bg-muted">
        <motion.div
          className="absolute top-0 left-0 h-full bg-primary"
          initial={{ width: "50%" }}
          animate={{ width: step === 1 ? "50%" : "100%" }}
          transition={{ duration: 0.3 }}
        />
      </div>
    </div>
  );
};

export default ProgressBar;
