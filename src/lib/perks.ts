/** Lifetime-free accounts + Ask-bar RGB light preference. */

export const LIFETIME_FREE_EMAILS = [
  "ibrahim01866094978@gmail.com",
  "mdsafi20277@gmail.com",
  "mdsafi20200@gmail.com",
];

export const isLifetimeFree = (email?: string | null) =>
  !!email && LIFETIME_FREE_EMAILS.includes(email.trim().toLowerCase());

const RGB_KEY = "ssc_rgb_light";

export const getRgbLight = () => {
  try {
    return localStorage.getItem(RGB_KEY) !== "0";
  } catch {
    return true;
  }
};

export const setRgbLight = (on: boolean) => {
  localStorage.setItem(RGB_KEY, on ? "1" : "0");
  window.dispatchEvent(new CustomEvent("ssc-rgb-light", { detail: on }));
};
