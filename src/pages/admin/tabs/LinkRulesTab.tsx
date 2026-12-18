import { SkeletonTableRows } from "../../../components/Skeleton";
import { useAuth } from "../../../auth/AuthProvider";
import { RefreshButton } from "../../../components/RefreshButton";
import { useI18n } from "../../../i18n/I18nProvider";
import { LinkRuleRow } from "./link-rules/LinkRuleRow";
import { NewLinkRuleForm } from "./link-rules/NewLinkRuleForm";
import { LINK_RULE_KINDS, useLinkRules } from "./link-rules/useLinkRules";

export function LinkRulesTab({ kind }: { kind: keyof typeof LINK_RULE_KINDS }) {
  const { idToken } = useAuth();
  const { t } = useI18n();
  const { endpoint, titleKey, variablesKey } = LINK_RULE_KINDS[kind];
  const rules = useLinkRules(endpoint);

  return (
    <div className="col-12">
      <div className="card card-primary card-outline">
        <div className="card-header d-flex flex-wrap align-items-center justify-content-between gap-3">
          <h3 className="card-title mb-0">{t(titleKey)}</h3>
          <RefreshButton
            disabled={!idToken}
            loading={rules.loading}
            onClick={() => void rules.loadRules()}
          />
        </div>
        <div className="card-body">
          {rules.errorMessage ? (
            <div className="alert alert-danger">{rules.errorMessage}</div>
          ) : null}
          <p className="text-secondary small mb-3">{t(variablesKey)}</p>
          <NewLinkRuleForm rules={rules} />

          {rules.rules.length || rules.loading ? (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>{t("ruleLabel")}</th>
                    <th>{t("ruleRegex")}</th>
                    <th>{t("ruleLinkTemplate")}</th>
                    <th>{t("enabled")}</th>
                    <th className="text-end">{t("actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.rules.length ? null : (
                    <SkeletonTableRows
                      columns={5}
                      label={t("loadingLinkRules")}
                    />
                  )}
                  {rules.rules.map((rule) => (
                    <LinkRuleRow key={rule.id} rule={rule} rules={rules} />
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state border rounded">{t("noLinkRules")}</div>
          )}
        </div>
      </div>
    </div>
  );
}
