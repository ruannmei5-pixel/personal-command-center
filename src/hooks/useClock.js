import { useEffect, useState } from "react";

export function useClock(options = {}) {
  const { lang = "en", hour12 = false, showSeconds = true } = options;
  const locale = lang === "id" ? "id-ID" : "en-US";

  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const time = now.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
    second: showSeconds ? "2-digit" : undefined,
    hour12,
  });

  const date = now.toLocaleDateString(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const hour = now.getHours();

  const greetings =
    lang === "id"
      ? ["Selamat Pagi", "Selamat Siang", "Selamat Sore", "Selamat Malam"]
      : ["Good Morning", "Good Afternoon", "Good Evening", "Good Night"];

  const greeting =
    hour < 11
      ? greetings[0]
      : hour < 15
      ? greetings[1]
      : hour < 18
      ? greetings[2]
      : greetings[3];

  return { time, date, greeting };
}
