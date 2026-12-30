#pragma once

#include "CoreMinimal.h"
#include <algorithm>
#include <cmath>

// Metres and radians throughout. Forward +X, right +Y, positive steering clockwise.
// Value-initialize a fresh FZDrive when entering a vehicle or teleporting.
struct FZDrive
{
    double Speed = 0, Steer = 0, Slip = 0, Roll = 0, Pitch = 0;
    double CameraYaw = 0, Impact = 0, WheelAngle = 0;
    int32 Gear = 1;
    bool bBraking = false, bDrifting = false, bOnRoad = true;

    void Step(double dt, double throttle, double steer, bool brake, FVector& pos, double& yaw,
              TFunctionRef<double(double,double)> ground, TFunctionRef<bool(double,double)> road,
              TFunctionRef<bool(double,double)> blocked)
    {
        constexpr double H = 1.0/120.0, Front = 1.18, Rear = 1.48, Base = Front + Rear;
        constexpr double HalfTrack = 0.808, PiRad = 3.141592653589793;
        using std::abs;
        using std::sin;
        using std::cos;
        using std::atan2;
        using std::hypot;
        using std::clamp;
        using std::max;
        const auto Sign = [](double v) { return double((v > 0) - (v < 0)); };
        const auto Touches = [&](double x, double y, double angle)
        {
            // Footprint probes against the same point query used for walking.
            const double fx = cos(angle), fy = sin(angle);
            for (int j = -2; j <= 2; ++j)
            {
                const double px = x + fx*j*0.93, py = y + fy*j*0.93;
                if (blocked(px - fy*0.65, py + fx*0.65) || blocked(px + fy*0.65, py - fx*0.65)
                    || blocked(px,py)) return true;
            }
            return false;
        };
        if (!bStarted)
        {
            CameraYaw = yaw;
            Along = Speed;
            Direction = Speed < 0 ? -1 : 1;
            bStarted = true;
        }
        throttle = abs(throttle) < 0.045 ? 0.0 : clamp(throttle,-1.0,1.0);
        steer = clamp(steer,-1.0,1.0);
        Remaining += clamp(dt,0.0,0.1);
        while (Remaining + 1e-10 >= H)
        {
            Remaining -= H;
            const double fx = cos(yaw), fy = sin(yaw), forward = abs(Along), speed = hypot(Along,Across);
            bOnRoad = road(pos.X,pos.Y);
            Grip += 0.08*((bOnRoad ? 1.0 : 0.59) - Grip);

            // A held opposite pedal first brakes, then engages reverse or drive.
            if (throttle == 0 || Sign(throttle) == Direction || forward >= 0.23) Hold = 0;
            else
            {
                Hold += H;
                if (Hold > 0.27 || (Speed == 0 && Direction == 1 && Hold == H))
                {
                    Direction = throttle < 0 ? -1 : 1;
                    Hold = 0;
                }
            }
            const bool stopping = throttle != 0 && Sign(throttle) != Direction;
            bBraking = stopping || brake;
            Hand += (brake ? 0.18 : 0.064)*((brake ? 1.0 : 0.0) - Hand);
            const double limit = 0.587/(1 + 0.0155*forward*forward);
            const double response = steer == 0 ? 14.0 : steer*Steer < 0 ? 17.0 : 10.0;
            Steer += (steer*(0.65 + 0.35*abs(steer))*limit - Steer)*(1 - std::exp(-response*H));
            const double sd = sin(Steer), cd = cos(Steer);

            const double motor = stopping ? 0.0 : throttle*(Direction < 0 ? 3.5 : std::min(5.7,85.0/max(1.0,forward)))
                *clamp(((Direction < 0 ? 8.0 : 36.0) - forward)/3,0.0,1.0)*(1 - 0.54*Hand);
            const double rise = ground(pos.X + fx*Front,pos.Y + fy*Front) - ground(pos.X - fx*Rear,pos.Y - fy*Rear);
            Grade += 0.15*(clamp(rise/Base,-0.32,0.32) - Grade);
            const double drag = 0.0017*Along*forward + 9.81*Grade;
            const double rolling = 0.21 + 3.51*(1 - Grip) + (throttle != 0 ? 0.0 : 0.57);
            const double service = stopping ? abs(throttle)*8.95*Grip : 0.0;

            // Bicycle dynamics with pitch load transfer and combined tire forces.
            const double load = clamp(Rear/Base - 0.018*(motor - service*Sign(Along)),0.38,0.76);
            const double capF = 9.81*Grip*load, capR = 9.81*Grip*(1 - load);
            const double driveF = clamp(0.43*motor - Sign(Along)*0.68*service,-capF,capF);
            const double driveR = clamp(0.57*motor - Sign(Along)*(0.32*service + Hand*3.8*Grip),-capR,capR);
            const double gripF = std::sqrt(max(0.01,capF*capF - driveF*driveF));
            const double gripR = std::sqrt(max(0.01,capR*capR - driveR*driveR))*(1 - 0.83*Hand);
            const double vFront = Across + Front*Rate;
            const double alpha = atan2(vFront*cd - Along*sd,max(3.0,abs(Along*cd + vFront*sd)));
            const double beta = atan2(Across - Rear*Rate,max(3.0,forward));
            const double sideF = -gripF*std::tanh(61*alpha/gripF);
            const double sideR = -gripR*std::tanh(73*beta/gripR);
            const double lateral = sideF*cd + driveF*sd;
            const double ax = driveF*cd - sideF*sd + driveR - drag, ay = lateral + sideR;
            const double assist = clamp((abs(Slip) - 0.16)*3.5,0.0,1.0);
            Rate += H*((Front*lateral - Rear*sideR)/1.38 - 0.32*Rate + assist*(Slip*Sign(Along)*6 - Rate*3.5));
            const double slow = clamp((5 - speed)/3,0.0,1.0);
            Rate = clamp(Rate + slow*0.37*(Along*std::tan(Steer)/Base - Rate),-1.7,1.7);
            const double du = Along + ax*H;
            double u = Sign(du)*max(0.0,abs(du) - rolling*H), v = Across + ay*H;
            v += slow*0.45*(Rear*Rate - v);
            if (bBraking && du*Along <= 0) u = 0;
            if (speed < 0.12 && (throttle == 0 || bBraking)) u = v = Rate = 0;
            double vx = u*fx - v*fy, vy = u*fy + v*fx;
            const double nx = pos.X + vx*H, ny = pos.Y + vy*H;
            Impact *= 0.91;
            if (!Touches(nx,ny,yaw + Rate*H))
            {
                pos.X = nx; pos.Y = ny; yaw += Rate*H;
            }
            else if (Rate != 0 && !Touches(nx,ny,yaw))
            {
                double lo = 0, hi = 1;
                for (int j = 0; j < 5; ++j)
                {
                    const double t = (lo + hi)*0.5;
                    if (Touches(nx,ny,yaw + Rate*H*t)) hi = t; else lo = t;
                }
                pos.X = nx; pos.Y = ny; Rate *= lo; yaw += Rate*H;
            }
            else
            {
                // Locate contact. Search both tangent directions around the blocked arc
                // so a scrape loses normal momentum while preserving travel along a wall.
                Rate = 0;
                double lo = 0, hi = 1;
                for (int j = 0; j < 7; ++j)
                {
                    const double t = (lo + hi)*0.5;
                    if (Touches(pos.X + vx*H*t,pos.Y + vy*H*t,yaw)) hi = t; else lo = t;
                }
                pos.X += vx*H*lo; pos.Y += vy*H*lo;
                const double incoming = atan2(vy,vx);
                const auto Boundary = [&](double side)
                {
                    double a = 0, b = PiRad;
                    for (int j = 0; j < 8; ++j)
                    {
                        const double mid = (a+b)*0.5, theta = incoming + side*mid;
                        if (Touches(pos.X + 0.18*cos(theta),pos.Y + 0.18*sin(theta),yaw)) a = mid;
                        else b = mid;
                    }
                    return side*b;
                };
                const double normal = incoming + (Boundary(1) + Boundary(-1))*0.5;
                const double mx = cos(normal), my = sin(normal), hit = max(0.0,vx*mx + vy*my);
                const double recoil = max(0.0,hit - 2)*0.06, tx = vx - hit*mx, ty = vy - hit*my;
                const double keep = max(0.0,1 - 0.105*hit/max(0.01,hypot(tx,ty)));
                Impact = max(Impact,hit);
                vx = tx*keep - mx*recoil; vy = ty*keep - my*recoil;
                const double left = (1 - lo)*H, gap = std::min(0.002,hypot(vx,vy)*H*0.018);
                const double x = pos.X + vx*left - gap*mx, y = pos.Y + vy*left - gap*my;
                if (!Touches(x,y,yaw)) { pos.X = x; pos.Y = y; }
                else if (!Touches(pos.X + vx*left,pos.Y,yaw)) { pos.X += vx*left; vy = 0; }
                else if (!Touches(pos.X,pos.Y + vy*left,yaw)) { pos.Y += vy*left; vx = 0; }
                else vx = vy = 0;
            }
            Along = vx*cos(yaw) + vy*sin(yaw);
            Across = -vx*sin(yaw) + vy*cos(yaw);
            Speed = hypot(Along,Across)*(Along < 0 ? -1 : 1);
            Slip = atan2(Across,max(2.0,abs(Along)));
            bDrifting = Speed > 5 && abs(Slip) > (bDrifting ? 0.102 : 0.17);
            BodyRoll += 0.065*((speed < 0.1 ? 0.0 : -0.009*ay) - BodyRoll);
            BodyPitch += 0.07*(0.005*ax - clamp(Impact*0.004,0.0,0.09) - BodyPitch);
            WheelAngle = std::fmod(WheelAngle + Along*H/0.335,2*PiRad);
            Gear = Direction < 0 ? -1 : 1 + (forward > 10) + (forward > 18) + (forward > 25) + (forward > 31);
            const double trail = Along > 0 ? clamp(Slip*0.48,-0.31,0.31) : 0.0;
            CameraYaw += std::remainder(yaw + trail - CameraYaw,2*PiRad)*(1 - std::exp(-8*H));
        }

        // UE positive pitch raises the nose. Positive roll lowers the right side.
        const double fx = cos(yaw), fy = sin(yaw);
        const auto Height = [&](double longitudinal, double lateral)
        {
            return ground(pos.X + fx*longitudinal - fy*lateral,pos.Y + fy*longitudinal + fx*lateral);
        };
        const double lf = Height(Front,-HalfTrack), rf = Height(Front,HalfTrack);
        const double lr = Height(-Rear,-HalfTrack), rr = Height(-Rear,HalfTrack);
        pos.Z = ground(pos.X,pos.Y);
        Pitch = std::atan((lf + rf - lr - rr)/(2*Base)) + BodyPitch;
        Roll = std::atan((lf + lr - rf - rr)*cos(Pitch)/(4*HalfTrack)) + BodyRoll;
    }

private:
    double Remaining = 0, Hold = 0, Hand = 0, Grip = 1, Grade = 0;
    double Along = 0, Across = 0, Rate = 0, BodyPitch = 0, BodyRoll = 0;
    int32 Direction = 1;
    bool bStarted = false;
};
