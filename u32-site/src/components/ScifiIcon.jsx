// src/components/ScifiIcon.jsx
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

const ScifiIcon = ({ icon, className = '', ...props }) => {
  return (
    <FontAwesomeIcon
      icon={icon}
      className={`transition duration-500 ease-in-out transform hover:scale-110 text-transparent bg-clip-text bg-gradient-to-r from-purple to-cyan drop-shadow-lg ${className}`}
      {...props}
    />
  );
};

export default ScifiIcon;