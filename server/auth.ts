import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { storage } from "./storage.ts";
import type { User } from "../shared/schema.ts";
import bcrypt from "bcryptjs";
import { scryptSync, timingSafeEqual } from "crypto";

declare global {
  namespace Express {
    interface User {
      id: string;
      email: string;
      name: string;
      role: string;
      phone: string | null;
      location: string | null;
    }
  }
}

function verifyLegacyScryptHash(password: string, hash: string): boolean {
  try {
    const [params, salt, derivedHex] = hash.split("$");
    if (!params || !salt || !derivedHex) {
      return false;
    }

    const [, nValue, rValue, pValue] = params.split(":");
    const keyLength = derivedHex.length / 2;
    const targetKey = Buffer.from(derivedHex, "hex");
    const saltBuffer = Buffer.from(salt, "base64");
    const derivedKey = scryptSync(password, saltBuffer, keyLength, {
      N: Number(nValue) || 16384,
      r: Number(rValue) || 8,
      p: Number(pValue) || 1,
    });

    if (targetKey.length !== derivedKey.length) {
      return false;
    }

    return timingSafeEqual(targetKey, derivedKey);
  } catch (error) {
    console.error("Failed to verify legacy scrypt hash:", error);
    return false;
  }
}

async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (storedHash.startsWith("scrypt:")) {
    return verifyLegacyScryptHash(password, storedHash);
  }
  return bcrypt.compare(password, storedHash);
}

export function setupAuth() {
  passport.use(
    new LocalStrategy(
      { usernameField: "email" },
      async (email, password, done) => {
        try {
          const user = await storage.getUserByEmail(email);
          
          if (!user) {
            return done(null, false, { message: "Invalid email or password" });
          }

          const isValidPassword = await verifyPassword(password, user.password);
          
          if (!isValidPassword) {
            return done(null, false, { message: "Invalid email or password" });
          }

          return done(null, {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            phone: user.phone,
            location: user.location,
          });
        } catch (error) {
          return done(error);
        }
      }
    )
  );

  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUser(id);
      if (!user) {
        return done(null, false);
      }
      done(null, {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        phone: user.phone,
        location: user.location,
      });
    } catch (error) {
      done(error);
    }
  });

  return passport;
}
