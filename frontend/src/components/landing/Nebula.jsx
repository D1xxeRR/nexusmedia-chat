import CosmicBackground from "../effects/CosmicBackground.jsx";

const Nebula = ({ children }) => (
  <CosmicBackground meteorRepeatStep={3}>{children}</CosmicBackground>
);

export default Nebula;
