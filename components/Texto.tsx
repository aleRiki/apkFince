import React, { createContext, forwardRef, useContext } from 'react';
import { StyleSheet, Text as TextoNativo, TextInput as CampoNativo, type TextInputProps, type TextProps, type TextStyle } from 'react-native';

const Dentro = createContext(false);

/** En Android cada peso es una familia distinta: `fontWeight` solo no cambia la letra. */
export function tipografia(estilo: TextStyle | undefined, anidado = false): TextStyle | null {
  const { fontWeight, fontSize = 14, fontFamily } = estilo ?? {};
  if (fontFamily || (anidado && fontWeight === undefined)) return null;
  const peso = fontWeight === 'bold' ? 700 : Number(fontWeight) || 400;
  const familia = peso >= 700 && fontSize >= 17 ? 'BricolageGrotesque_700Bold'
    : peso >= 700 ? 'HankenGrotesk_700Bold' : peso >= 600 ? 'HankenGrotesk_600SemiBold' : peso >= 500 ? 'HankenGrotesk_500Medium' : 'HankenGrotesk_400Regular';
  return { fontFamily: familia, fontWeight: 'normal' };
}

export const Text = forwardRef<TextoNativo, TextProps>(function Text({ style, ...props }, ref) {
  const anidado = useContext(Dentro);
  return (
    <Dentro.Provider value>
      <TextoNativo ref={ref} style={[style, tipografia(StyleSheet.flatten(style), anidado)]} {...props} />
    </Dentro.Provider>
  );
});

export const TextInput = forwardRef<CampoNativo, TextInputProps>(function TextInput({ style, ...props }, ref) {
  return <CampoNativo ref={ref} style={[style, tipografia(StyleSheet.flatten(style))]} {...props} />;
});
export type TextInput = CampoNativo;
