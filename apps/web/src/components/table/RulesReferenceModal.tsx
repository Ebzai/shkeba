"use client";

import React from "react";
import { Modal } from "../ui/Modal";

interface RulesReferenceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RulesReferenceModal({
  isOpen,
  onClose,
}: RulesReferenceModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="📜 دليل قوانين الشكبة الليبية">
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "14px",
          maxHeight: "65vh",
          overflowY: "auto",
          paddingLeft: "4px",
          fontSize: "0.9rem",
          color: "#e2e8f0",
          lineHeight: 1.6,
        }}
      >
        {/* Section 1: Overview */}
        <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "12px", borderRadius: "10px" }}>
          <h4 style={{ color: "#d4af37", margin: "0 0 6px 0", fontSize: "1rem" }}>
            1. نوع اللعبة والأنماط
          </h4>
          <p style={{ margin: 0 }}>
            تُلعب الشكبة بورق اللعب الإيطالي التقليدي المكون من <strong>40 ورقة</strong> (ديناري، سباتي، كوبا، سيوف).
            تدعم نمط <strong>2 ضد 2</strong> (3 توزيعات: 16 كرت ثم 12 ثم 12) ونمط <strong>1 ضد 1</strong> (6 توزيعات: 10 كروت ثم 5×6). الفوز بالوصول إلى <strong>61 نقطة</strong>.
          </p>
        </div>

        {/* Section 2: Values */}
        <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "12px", borderRadius: "10px" }}>
          <h4 style={{ color: "#d4af37", margin: "0 0 6px 0", fontSize: "1rem" }}>
            2. قيم الأوراق (Card Values)
          </h4>
          <ul style={{ margin: "4px 0", paddingRight: "20px" }}>
            <li><strong>1 (الآس / السكيرو):</strong> قيمته 1</li>
            <li><strong>2 إلى 7:</strong> قيمتها الرقمية المباشرة (2 إلى 7)</li>
            <li><strong>الغلام (Jack / 8):</strong> قيمته 8</li>
            <li><strong>السفيرة / الخيل (Queen / 9):</strong> قيمتها 9</li>
            <li><strong>الشايب (King / 10):</strong> قيمته 10</li>
          </ul>
        </div>

        {/* Section 3: Capture Rules & Priority */}
        <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "12px", borderRadius: "10px" }}>
          <h4 style={{ color: "#d4af37", margin: "0 0 6px 0", fontSize: "1rem" }}>
            3. أولوية الأكل الصارمة (Capture Priority)
          </h4>
          <ol style={{ margin: "4px 0", paddingRight: "20px" }}>
            <li>
              <strong>الأكل المطابق (Matching Capture):</strong> إذا كانت هناك ورقة على الطاولة مطابقة لقيمة ورقتك، <strong>يجب أكل ورقة مطابقة واحدة فقط</strong> ولا يجوز أكل المجموع.
            </li>
            <li>
              <strong>أكل المجموع (Sum Capture):</strong> فقط في حال <em>عدم وجود</em> ورقة مطابقة، يحق للاعب أكل مجموعة أوراق يساوي مجموع قيمها قيمة كرته.
            </li>
            <li>
              <strong>الرمي (Drop):</strong> إذا لم تتوفر ورقة مطابقة أو مجموع، تُرمى الورقة على الطاولة.
            </li>
          </ol>
        </div>

        {/* Section 4: Shkeba Definition */}
        <div style={{ background: "rgba(212, 175, 55, 0.12)", border: "1px solid rgba(212, 175, 55, 0.3)", padding: "12px", borderRadius: "10px" }}>
          <h4 style={{ color: "#fbbf24", margin: "0 0 6px 0", fontSize: "1rem" }}>
            4. الشكبة (Shkeba) 🔥
          </h4>
          <p style={{ margin: 0 }}>
            تتحقق <strong>الشكبة</strong> عندما ينجح اللاعب في <strong>إفراغ الطاولة تماماً من جميع الأوراق</strong> بحركة أكل صحيحة.
            تمنح الشكبة <strong>نقاطاً مساوية لقيمة الكرت الملعوب الحسابية (1 إلى 10 نقاط)</strong> (مثال: الشايب=10، السفيرة=9، الغلام=8، السبعة=7... الآس=1).
            <br />
            <em>استثناء:</em> الكرت الأخير رقم 40 في الجولة لا يُحسب شكبة.
          </p>
        </div>

        {/* Section 5: Round Scoring */}
        <div style={{ background: "rgba(15, 23, 42, 0.6)", padding: "12px", borderRadius: "10px" }}>
          <h4 style={{ color: "#d4af37", margin: "0 0 6px 0", fontSize: "1rem" }}>
            5. الشروط الأساسية الأربعة (نقطة واحدة لكل شرط)
          </h4>
          <ul style={{ margin: "4px 0", paddingRight: "20px" }}>
            <li><strong>كارطة (Carta):</strong> الفريق الذي يجمع أكثر من 20 ورقة (21 فأكثر) ينال 1 نقطة. عند تعادل 20-20 = باجي (0-0).</li>
            <li><strong>ديناري (Dinari):</strong> الفريق الذي يجمع أكثر من 5 كروت ديناري (6 فأكثر) ينال 1 نقطة. عند تعادل 5-5 = باجي (0-0).</li>
            <li><strong>السبعة الحية (7 Dinari):</strong> 1 نقطة لحائز كرت 7 ديناري (♦7).</li>
            <li><strong>البرميلة (Barmeela):</strong> 1 نقطة لمن يملك 3 أو 4 سبعات. في حال تعادل السبعات (2-2)، من يملك 3 أو 4 ستات ينال النقطة. وإلا = باجي (0-0).</li>
          </ul>
        </div>

        {/* Section 6: Special Rules */}
        <div style={{ background: "rgba(212, 175, 55, 0.12)", border: "1px solid rgba(212, 175, 55, 0.3)", padding: "12px", borderRadius: "10px" }}>
          <h4 style={{ color: "#fbbf24", margin: "0 0 6px 0", fontSize: "1rem" }}>
            6. قواعد الديناري الخاصة وتصفيرتين 9 🌟
          </h4>
          <ul style={{ margin: "4px 0", paddingRight: "20px" }}>
            <li><strong>تصفيرتين 9:</strong> أكل كرت 9 ديناري (السفيرة) مرتين خلال المباراة = <strong>فوز فوري بالمباراة كاملة</strong>.</li>
            <li><strong>8 ديناري:</strong> جمع 8 كروت ديناري في جولة واحدة = <strong>10 نقاط</strong> مع احتساب شكبات ونقاط فريقك، وإلغاء نقاط الجولة بالكامل (الشكبات والقوانين الأربعة) للخصم.</li>
            <li><strong>9 ديناري:</strong> جمع 9 كروت ديناري في جولة واحدة = <strong>تصفير رصيد الخصم التراكمي في المباراة إلى 0</strong>.</li>
            <li><strong>10 ديناري:</strong> جمع جميع كروت الديناري العشرة في جولة واحدة = <strong>فوز فوري بالمباراة</strong>.</li>
          </ul>
        </div>

        <button
          type="button"
          className="btn-primary"
          onClick={onClose}
          style={{ width: "100%", padding: "10px", marginTop: "6px" }}
        >
          فهمت القوانين
        </button>
      </div>
    </Modal>
  );
}
