
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { User, Briefcase } from "lucide-react";

interface StepOneProps {
  userType: string;
  onUserTypeSelect: (type: string) => void;
}

const StepOne = ({ userType, onUserTypeSelect }: StepOneProps) => {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-center">What best describes you?</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Button
          variant="outline"
          className={`h-32 flex-col ${
            userType === "student" ? "border-primary" : ""
          }`}
          onClick={() => onUserTypeSelect("student")}
        >
          <User className="w-8 h-8 mb-2" />
          <span>I'm a student 🎓</span>
        </Button>
        <Button
          variant="outline"
          className={`h-32 flex-col ${
            userType === "professional" ? "border-primary" : ""
          }`}
          onClick={() => onUserTypeSelect("professional")}
        >
          <Briefcase className="w-8 h-8 mb-2" />
          <span>I'm a working professional 💼</span>
        </Button>
      </div>
    </div>
  );
};

export default StepOne;
