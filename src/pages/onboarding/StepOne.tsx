
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { User, Briefcase } from "lucide-react";

interface StepOneProps {
  userType: string;
  onUserTypeChange: (type: string) => void;
  onNext: () => void;
}

const StepOne = ({ userType, onUserTypeChange, onNext }: StepOneProps) => {
  return (
    <div className="space-y-6 py-4">
      <h2 className="text-2xl font-bold text-center">What best describes you?</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Button
          variant="outline"
          className={`h-32 flex-col ${
            userType === "student" ? "border-primary border-2" : ""
          }`}
          onClick={() => onUserTypeChange("student")}
        >
          <User className="w-8 h-8 mb-2" />
          <span>I'm a student 🎓</span>
        </Button>
        <Button
          variant="outline"
          className={`h-32 flex-col ${
            userType === "professional" ? "border-primary border-2" : ""
          }`}
          onClick={() => onUserTypeChange("professional")}
        >
          <Briefcase className="w-8 h-8 mb-2" />
          <span>I'm a working professional 💼</span>
        </Button>
      </div>
      <div className="flex justify-end mt-6">
        <Button 
          onClick={onNext} 
          disabled={!userType}
        >
          Next
        </Button>
      </div>
    </div>
  );
};

export default StepOne;
