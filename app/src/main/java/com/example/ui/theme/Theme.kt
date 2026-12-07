package com.example.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

private val StudioDarkColorScheme = darkColorScheme(
    primary = CoralPrimary,
    onPrimary = OnCoralPrimary,
    primaryContainer = CoralPrimaryContainer,
    onPrimaryContainer = OnCoralContainer,
    secondary = IndigoSecondary,
    onSecondary = OnCoralPrimary,
    secondaryContainer = IndigoSecondaryContainer,
    onSecondaryContainer = OnIndigoContainer,
    tertiary = CyanTertiary,
    onTertiary = StudioBackground,
    tertiaryContainer = CyanTertiaryContainer,
    onTertiaryContainer = OnCyanContainer,
    background = StudioBackground,
    onBackground = StudioTextPrimary,
    surface = StudioSurface,
    onSurface = StudioTextPrimary,
    surfaceVariant = StudioSurfaceHigh,
    onSurfaceVariant = StudioTextSecondary,
    surfaceContainerLowest = StudioBackground,
    surfaceContainerLow = StudioSurface,
    surfaceContainer = StudioSurfaceHigh,
    surfaceContainerHigh = StudioSurfaceHighest,
    outline = StudioOutline,
    error = RiskCrimson,
    errorContainer = RiskCrimsonBg,
    onError = OnCoralPrimary,
    onErrorContainer = ColorTokens.ErrorText
)

private object ColorTokens {
    val ErrorText = androidx.compose.ui.graphics.Color(0xFFFFD9DF)
}

private val StudioLightColorScheme = lightColorScheme(
    primary = CoralPrimary,
    onPrimary = OnCoralPrimary,
    primaryContainer = OnCoralContainer,
    onPrimaryContainer = CoralPrimaryContainer,
    secondary = IndigoSecondary,
    onSecondary = OnCoralPrimary,
    secondaryContainer = OnIndigoContainer,
    onSecondaryContainer = IndigoSecondaryContainer,
    tertiary = CyanTertiary,
    background = LightBackground,
    onBackground = LightTextPrimary,
    surface = LightSurface,
    onSurface = LightTextPrimary,
    surfaceVariant = LightSurfaceHigh,
    onSurfaceVariant = LightTextSecondary,
    outline = StudioOutline.copy(alpha = 0.28f),
    error = RiskCrimson
)

val StudioShapes = Shapes(
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(22.dp),
    extraLarge = RoundedCornerShape(28.dp)
)

@Composable
fun ClipCraftTheme(
    darkTheme: Boolean = true,
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) StudioDarkColorScheme else StudioLightColorScheme

    MaterialTheme(
        colorScheme = colorScheme,
        typography = ClipCraftTypography,
        shapes = StudioShapes,
        content = content
    )
}
