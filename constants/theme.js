import { Dimensions } from "react-native";
const { width, height } = Dimensions.get("window");

export const COLORS = {
    // base colors
    primary:"#2b70f2", 
    secondary:"#eeeef8",   
    white:"#ffffff",
    yellow:"#ffc74f",
    green:"#4FAE5A",
    black: "#1E1F20",
    gray:"#8f999d",
    red:"#f95f5f",
    lightgreen:"#88D66C",
};


export const FONTS = {
    regular: "Roboto-regular",
    italic:"Roboto-BlackItalic",
    bold :"Roboto-Bold",
    medium :"Roboto-Medium"
};

// Light/Dark theme palettes
export const LIGHT_THEME = {
  dark: false,
  colors: {
    primary: COLORS.primary,
    background: COLORS.white,
    card: "#f8faff",
    text: "#0f172a",
    border: "#e2e8f0",
    notification: "#1d4ed8"
  }
};

export const DARK_THEME = {
  dark: true,
  colors: {
    primary: "#3b82f6",
    background: "#0b1020",
    card: "#12172a",
    text: "#e5e7eb",
    border: "#1f2937",
    notification: "#60a5fa"
  }
};

const appTheme = { COLORS,  FONTS };

export default appTheme;
