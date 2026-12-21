import React, { useState } from "react";
import axios from "axios";
import css from "./LandingPage.module.css";
import toast from "react-hot-toast";
import { authService } from "../../services/authService";
import { getApiErrorMessage } from "../../api/api";
import PromoQuestCards from "../PromoQuestCards/PromoQuestCards";
import { useAuth } from "../../hooks/useAuth";

export default function LandingPage() {
    const { login } = useAuth();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const validateForm = () => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email.trim())) {
            toast.error(
                "Неправильный формат почты. Пожалуйста, повторите ввод."
            );
            return false;
        }

        if (password.length < 8) {
            toast.error(
                "Пароль должен быть не меньше 8 символов. Пожалуйста, повторите ввод."
            );
            return false;
        }

        return true;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (isSubmitting || !validateForm()) {
            return;
        }

        const trimmedEmail = email.trim();
        setIsSubmitting(true);

        try {
            const loginResponse = await authService.login({
                email: trimmedEmail,
                password,
            });
            login(loginResponse.data);
            toast.success("Авторизация прошла успешно!");
        } catch (loginError: unknown) {
            const isNetworkOrServerError =
                axios.isAxiosError(loginError) &&
                (!loginError.response || loginError.response.status >= 500);

            if (isNetworkOrServerError) {
                toast.error(
                    getApiErrorMessage(
                        loginError,
                        "Ошибка соединения с сервером."
                    )
                );
                return;
            }

            try {
                await authService.register({ email: trimmedEmail, password });
                toast.success("Вы зарегистрировались, спасибо за регистрацию.");
                const newLoginResponse = await authService.login({
                    email: trimmedEmail,
                    password,
                });
                login(newLoginResponse.data);
            } catch (registerError: unknown) {
                toast.error(
                    getApiErrorMessage(
                        registerError,
                        "Ошибка! Проверьте введенные данные."
                    )
                );
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className={css.landingPageContainer}>
            <div className={css.mainContentWrapper}>
                <div className={css.landingContent}>
                    <h1 className={css.landingH1}>Questify</h1>
                    <h2 className={css.landingH2}>
                        Questify will turn your life into a thrilling game full
                        of amazing quests and exciting challenges.
                    </h2>
                    <div className={css.authSection}>
                        <p>Choose your name to sign up or log in</p>
                        <form
                            onSubmit={handleSubmit}
                            className={css.inputGroup}
                        >
                            <div className={css.inputWrapper}>
                                <input
                                    id="login-email"
                                    name="email"
                                    type="email"
                                    className={css.usernameInput}
                                    placeholder="Your email..."
                                    aria-label="Email address"
                                    autoComplete="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                                <input
                                    id="login-password"
                                    name="password"
                                    type="password"
                                    className={css.usernameInput}
                                    placeholder="Your password..."
                                    aria-label="Password"
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                />
                            </div>
                            <button
                                type="submit"
                                className={css.goButton}
                                disabled={isSubmitting}
                            >
                                go!
                            </button>
                        </form>
                    </div>
                </div>
                <PromoQuestCards />
            </div>
            <div className={css.bgStack}>
                <div className={css.backgroundShapeGray} />
                <div className={css.backgroundShapeBlue} />
            </div>
        </div>
    );
}
